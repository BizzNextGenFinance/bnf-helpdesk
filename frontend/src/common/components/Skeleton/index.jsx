import styled from "styled-components";

const SkeletonBase = styled.div`
  background: linear-gradient(90deg, var(--Color-Background-Hover) 0px, var(--Color-Border-Default) 50px, var(--Color-Background-Hover) 100px);
  background-size: 200px 100%;
  animation: shimmer 1.2s ease-in-out infinite;
  border-radius: ${({ radius }) => radius || "var(--Radius-SM)"};
`;

const SkeletonText = styled(SkeletonBase)`
  height: ${({ height }) => height || "16px"};
  width: ${({ width }) => width || "100%"};
`;

const SkeletonCircle = styled(SkeletonBase)`
  width: ${({ size }) => size || "40px"};
  height: ${({ size }) => size || "40px"};
  border-radius: var(--Radius-Full);
`;

const SkeletonRect = styled(SkeletonBase)`
  width: ${({ width }) => width || "100%"};
  height: ${({ height }) => height || "100px"};
`;

const SkeletonContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--Space-4);
`;

const SkeletonRow = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-3);
`;

const SkeletonContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--Space-2);
`;

export const Skeleton = {
  Text: SkeletonText,
  Circle: SkeletonCircle,
  Rect: SkeletonRect,
};

export const SkeletonLoader = ({ rows = 3, showAvatar = false }) => {
  return (
    <SkeletonContainer>
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonRow key={index}>
          {showAvatar && <Skeleton.Circle size="40px" />}
          <SkeletonContent>
            <Skeleton.Text width="60%" />
            <Skeleton.Text width="40%" height="12px" />
          </SkeletonContent>
        </SkeletonRow>
      ))}
    </SkeletonContainer>
  );
};

export default Skeleton;
