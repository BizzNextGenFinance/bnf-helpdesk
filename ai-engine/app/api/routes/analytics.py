"""
Analytics API Routes

Complaint pattern detection and trend analysis for GRO dashboard.
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
import numpy as np
from sklearn.cluster import DBSCAN
from collections import Counter

from app.core import logger, settings
from app.services import get_embedding_service, get_llm_client

router = APIRouter(prefix="/analytics", tags=["analytics"])


# ─── Request/Response Models ─────────────────────────────────────────────────

class ComplaintInput(BaseModel):
    """Single complaint for pattern analysis"""
    case_id: str = Field(..., description="Unique case identifier")
    case_number: str = Field(..., description="Human-readable case number")
    category_code: str = Field(..., description="Category code")
    category_name: str = Field(..., description="Category name")
    customer_message: str = Field(..., description="First customer message describing the issue")
    created_at: str = Field(..., description="Case creation timestamp")
    priority: str = Field(default="MEDIUM", description="Case priority")


class PatternAnalysisRequest(BaseModel):
    """Request for pattern analysis"""
    complaints: List[ComplaintInput] = Field(..., description="List of complaints to analyze")
    min_cluster_size: int = Field(default=3, description="Minimum cases to form a pattern")
    time_window_hours: int = Field(default=168, description="Time window for analysis (default 7 days)")


class DetectedPattern(BaseModel):
    """A detected complaint pattern/cluster"""
    id: str = Field(..., description="Pattern identifier")
    title: str = Field(..., description="AI-generated pattern title")
    summary: str = Field(..., description="AI-generated summary of the pattern")
    severity: str = Field(..., description="Pattern severity: CRITICAL, HIGH, MEDIUM, LOW")
    case_count: int = Field(..., description="Number of cases in this pattern")
    category_code: str = Field(..., description="Primary category code")
    category_name: str = Field(..., description="Primary category name")
    keywords: List[str] = Field(..., description="Common keywords in complaints")
    sample_case_ids: List[str] = Field(..., description="Sample case IDs")
    sample_case_numbers: List[str] = Field(..., description="Sample case numbers")
    time_range: str = Field(..., description="Time range description")
    suggested_team: str = Field(..., description="Suggested team to handle")
    suggested_action: str = Field(..., description="Suggested action to take")
    trend: str = Field(default="STABLE", description="Trend: RISING, STABLE, FALLING")


class PatternAnalysisResponse(BaseModel):
    """Response with detected patterns"""
    success: bool = True
    patterns: List[DetectedPattern] = Field(default_factory=list)
    total_complaints_analyzed: int = Field(..., description="Total complaints analyzed")
    generated_at: str = Field(..., description="Timestamp when analysis was generated")
    analysis_duration_ms: int = Field(..., description="Time taken for analysis")


# ─── Helper Functions ────────────────────────────────────────────────────────

def extract_keywords(texts: List[str], top_n: int = 5) -> List[str]:
    """Extract common keywords from complaint texts"""
    # Common stop words to exclude
    stop_words = {
        'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'she', 'it', 'they',
        'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
        'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
        'should', 'may', 'might', 'must', 'shall', 'can', 'to', 'of', 'in',
        'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through',
        'and', 'but', 'or', 'nor', 'so', 'yet', 'both', 'either', 'neither',
        'not', 'only', 'just', 'also', 'very', 'too', 'more', 'most', 'less',
        'this', 'that', 'these', 'those', 'what', 'which', 'who', 'whom',
        'please', 'help', 'want', 'need', 'get', 'got', 'know', 'think',
        'mera', 'meri', 'mere', 'hai', 'ho', 'hain', 'tha', 'thi', 'the',
        'ka', 'ki', 'ke', 'ko', 'se', 'me', 'par', 'pe', 'kya', 'kaise',
        'aur', 'ya', 'lekin', 'magar', 'toh', 'bhi', 'hi', 'nahi', 'nhi',
        'ek', 'do', 'teen', 'abhi', 'ab', 'yeh', 'woh', 'kuch', 'bahut',
    }

    # Tokenize and count words
    word_counts = Counter()
    for text in texts:
        words = text.lower().split()
        for word in words:
            # Clean word
            word = ''.join(c for c in word if c.isalnum())
            if word and len(word) > 2 and word not in stop_words:
                word_counts[word] += 1

    # Return top keywords
    return [word for word, _ in word_counts.most_common(top_n)]


def calculate_severity(case_count: int, avg_priority_score: float) -> str:
    """Calculate pattern severity based on case count and priorities"""
    if case_count >= 20 or avg_priority_score >= 2.5:
        return "CRITICAL"
    elif case_count >= 10 or avg_priority_score >= 2.0:
        return "HIGH"
    elif case_count >= 5:
        return "MEDIUM"
    return "LOW"


def get_priority_score(priority: str) -> float:
    """Convert priority to numeric score"""
    scores = {"LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}
    return scores.get(priority.upper(), 2)


def suggest_team(category_code: str, keywords: List[str]) -> str:
    """Suggest team based on category and keywords"""
    category_lower = category_code.lower()
    keywords_lower = [k.lower() for k in keywords]

    # Payment/EMI related
    if any(k in category_lower for k in ['emi', 'payment', 'deduction', 'charge']):
        if any(k in keywords_lower for k in ['double', 'twice', 'duplicate', 'baar']):
            return "Tech Team + Finance"
        return "Finance Team"

    # Loan related
    if any(k in category_lower for k in ['loan', 'disbursement', 'sanction']):
        return "Operations Team"

    # Document related
    if any(k in category_lower for k in ['noc', 'document', 'statement', 'certificate']):
        return "Documentation Team"

    # Collection/harassment
    if any(k in category_lower for k in ['collection', 'harassment', 'recovery']):
        return "Compliance Team"

    return "Operations Team"


# ─── Main Endpoint ───────────────────────────────────────────────────────────

@router.post("/analyze-patterns", response_model=PatternAnalysisResponse)
async def analyze_complaint_patterns(request: PatternAnalysisRequest):
    """
    Analyze complaints to detect patterns using AI-based semantic clustering.

    This endpoint:
    1. Generates embeddings for each complaint text
    2. Clusters similar complaints using DBSCAN
    3. Identifies significant patterns (clusters above threshold)
    4. Generates AI summaries for each pattern
    """
    import time
    start_time = time.time()

    complaints = request.complaints
    if not complaints:
        return PatternAnalysisResponse(
            patterns=[],
            total_complaints_analyzed=0,
            generated_at=datetime.utcnow().isoformat(),
            analysis_duration_ms=0
        )

    logger.info(f"Analyzing {len(complaints)} complaints for patterns")

    try:
        # Step 1: Generate embeddings for all complaint texts
        embedding_service = get_embedding_service()
        texts = [c.customer_message for c in complaints]

        logger.info("Generating embeddings for complaints...")
        embeddings = await embedding_service.embed_batch(texts)

        if not embeddings or len(embeddings) != len(complaints):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to generate embeddings for complaints"
            )

        # Step 2: Cluster using DBSCAN
        logger.info("Clustering complaints...")
        embeddings_array = np.array(embeddings)

        # DBSCAN parameters tuned for complaint clustering
        # eps: maximum distance between samples (lower = tighter clusters)
        # min_samples: minimum samples to form a cluster
        clustering = DBSCAN(
            eps=0.3,  # Cosine distance threshold
            min_samples=request.min_cluster_size,
            metric='cosine'
        ).fit(embeddings_array)

        labels = clustering.labels_
        unique_labels = set(labels)
        unique_labels.discard(-1)  # Remove noise label

        logger.info(f"Found {len(unique_labels)} clusters (excluding noise)")

        # Step 3: Build patterns from clusters
        patterns = []
        llm_client = get_llm_client()

        for cluster_id in unique_labels:
            # Get complaints in this cluster
            cluster_indices = [i for i, label in enumerate(labels) if label == cluster_id]
            cluster_complaints = [complaints[i] for i in cluster_indices]

            if len(cluster_complaints) < request.min_cluster_size:
                continue

            # Extract cluster data
            cluster_texts = [c.customer_message for c in cluster_complaints]
            cluster_categories = [c.category_code for c in cluster_complaints]
            cluster_priorities = [get_priority_score(c.priority) for c in cluster_complaints]

            # Find most common category
            category_counts = Counter(cluster_categories)
            primary_category = category_counts.most_common(1)[0][0]
            primary_category_name = next(
                (c.category_name for c in cluster_complaints if c.category_code == primary_category),
                primary_category
            )

            # Extract keywords
            keywords = extract_keywords(cluster_texts)

            # Calculate severity
            avg_priority = sum(cluster_priorities) / len(cluster_priorities)
            severity = calculate_severity(len(cluster_complaints), avg_priority)

            # Suggest team
            team = suggest_team(primary_category, keywords)

            # Get time range
            timestamps = [c.created_at for c in cluster_complaints]
            time_range = f"Last {request.time_window_hours} hours"

            # Sample cases (up to 5)
            sample_cases = cluster_complaints[:5]

            # Step 4: Generate AI summary for this pattern
            try:
                summary_prompt = f"""Analyze these customer complaints and provide a brief summary:

Complaints ({len(cluster_complaints)} total):
{chr(10).join([f'- {t[:200]}...' if len(t) > 200 else f'- {t}' for t in cluster_texts[:10]])}

Provide:
1. A short title (max 6 words) describing the common issue
2. A 2-3 sentence summary of what customers are complaining about
3. A suggested action to resolve the root cause

Format your response as:
TITLE: [title here]
SUMMARY: [summary here]
ACTION: [action here]"""

                summary_response = await llm_client.generate(
                    prompt=summary_prompt,
                    system_prompt="You are an analyst helping identify complaint patterns. Be concise and actionable.",
                    max_tokens=300
                )

                # Parse response
                response_text = summary_response.get('content', '')

                title = primary_category_name
                summary = f"{len(cluster_complaints)} customers reporting similar issues related to {primary_category_name}"
                action = f"Investigate {primary_category_name} issues and coordinate with {team}"

                for line in response_text.split('\n'):
                    line = line.strip()
                    if line.startswith('TITLE:'):
                        title = line.replace('TITLE:', '').strip()
                    elif line.startswith('SUMMARY:'):
                        summary = line.replace('SUMMARY:', '').strip()
                    elif line.startswith('ACTION:'):
                        action = line.replace('ACTION:', '').strip()

            except Exception as e:
                logger.warning(f"Failed to generate AI summary: {e}")
                title = f"{primary_category_name} Issues"
                summary = f"{len(cluster_complaints)} customers reporting similar issues related to {primary_category_name}"
                action = f"Investigate and coordinate with {team}"

            # Create pattern object
            pattern = DetectedPattern(
                id=f"pattern-{cluster_id}",
                title=title,
                summary=summary,
                severity=severity,
                case_count=len(cluster_complaints),
                category_code=primary_category,
                category_name=primary_category_name,
                keywords=keywords,
                sample_case_ids=[c.case_id for c in sample_cases],
                sample_case_numbers=[c.case_number for c in sample_cases],
                time_range=time_range,
                suggested_team=team,
                suggested_action=action,
                trend="STABLE"  # Could be enhanced with historical comparison
            )
            patterns.append(pattern)

        # Sort patterns by severity and case count
        severity_order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
        patterns.sort(key=lambda p: (severity_order.get(p.severity, 4), -p.case_count))

        duration_ms = int((time.time() - start_time) * 1000)
        logger.info(f"Pattern analysis complete: {len(patterns)} patterns found in {duration_ms}ms")

        return PatternAnalysisResponse(
            patterns=patterns,
            total_complaints_analyzed=len(complaints),
            generated_at=datetime.utcnow().isoformat(),
            analysis_duration_ms=duration_ms
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Pattern analysis failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Pattern analysis failed: {str(e)}"
        )
