/**
 * Document Status Badge
 *
 * Displays document processing status with real-time updates.
 */

import { useEffect, useRef } from "react";
import styled, { keyframes } from "styled-components";
import { useDocumentStatus } from "../../common/hooks/useDocumentStatus";

const STATUS_CONFIG = {
    PENDING: {
        label: "Pending",
        color: "var(--Color-Status-Warning)",
        bgColor: "var(--Color-Status-Warning-Light)",
    },
    PROCESSING: {
        label: "Processing",
        color: "var(--Color-Action-Primary)",
        bgColor: "var(--Color-Action-Primary-Light)",
        animate: true,
    },
    COMPLETED: {
        label: "Completed",
        color: "var(--Color-Status-Success)",
        bgColor: "var(--Color-Status-Success-Light)",
    },
    FAILED: {
        label: "Failed",
        color: "var(--Color-Status-Error)",
        bgColor: "var(--Color-Status-Error-Light)",
    },
};

export function DocumentStatusBadge({ documentId, initialStatus, onStatusChange }) {
    const shouldSubscribe = initialStatus === "PENDING" || initialStatus === "PROCESSING";
    const onStatusChangeRef = useRef(onStatusChange);

    useEffect(() => {
        onStatusChangeRef.current = onStatusChange;
    }, [onStatusChange]);

    const { status: liveStatus } = useDocumentStatus(
        shouldSubscribe ? documentId : null,
        {
            onStatusChange: (status) => {
                onStatusChangeRef.current?.(status);
            },
        }
    );

    const currentStatus = liveStatus?.status || initialStatus;
    const config = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.PENDING;

    return (
        <Badge $color={config.color} $bgColor={config.bgColor}>
            {config.animate && <Spinner />}
            <StatusLabel>{config.label}</StatusLabel>
        </Badge>
    );
}

const spin = keyframes`
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
`;

const Badge = styled.span`
    display: inline-flex;
    align-items: center;
    gap: var(--Space-1);
    padding: var(--Space-1) var(--Space-2);
    border-radius: var(--Radius-Full);
    font-size: var(--Font-Size-XS);
    font-weight: var(--Font-Weight-Medium);
    color: ${({ $color }) => $color};
    background: ${({ $bgColor }) => $bgColor};
`;

const Spinner = styled.span`
    width: 12px;
    height: 12px;
    border: 2px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: ${spin} 0.8s linear infinite;
`;

const StatusLabel = styled.span``;

export default DocumentStatusBadge;
