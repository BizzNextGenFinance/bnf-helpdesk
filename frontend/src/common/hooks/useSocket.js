import { useEffect, useCallback, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import socketService from "../../services/socket.service";
import {
  caseReceived,
  caseUpdatedRealtime,
  messageReceived,
} from "../redux/actions/caseActions";
import { showToast } from "../redux/actions/uiActions";

export const useSocket = () => {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const isConnected = useRef(false);

  // Connect on mount if authenticated
  useEffect(() => {
    if (isAuthenticated && !isConnected.current) {
      socketService.connect(); // No token needed - uses cookies
      isConnected.current = true;

      // Set up global event handlers
      const unsubCaseCreated = socketService.onCaseCreated((data) => {
        dispatch(caseReceived(data));
        dispatch(showToast(`New case: ${data.caseNumber}`, "info"));
      });

      const unsubCaseUpdated = socketService.onCaseUpdated((data) => {
        dispatch(caseUpdatedRealtime(data));
      });

      const unsubCaseAssigned = socketService.onCaseAssigned((data) => {
        dispatch(caseUpdatedRealtime(data));
        dispatch(showToast(`Case ${data.caseNumber} assigned to you`, "info"));
      });

      const unsubCaseEscalated = socketService.onCaseEscalated((data) => {
        dispatch(caseUpdatedRealtime(data));
        dispatch(showToast(`Case ${data.caseNumber} escalated: ${data.reason}`, "warning"));
      });

      const unsubNotification = socketService.onNotification((data) => {
        dispatch(showToast(data.message, data.type || "info"));
      });

      const unsubSLAWarning = socketService.onSLAWarning((data) => {
        dispatch(showToast(`SLA warning: Case ${data.caseNumber}`, "warning"));
      });

      const unsubSLABreach = socketService.onSLABreach((data) => {
        dispatch(showToast(`SLA breached: Case ${data.caseNumber}`, "error"));
      });

      return () => {
        unsubCaseCreated();
        unsubCaseUpdated();
        unsubCaseAssigned();
        unsubCaseEscalated();
        unsubNotification();
        unsubSLAWarning();
        unsubSLABreach();
        socketService.disconnect();
        isConnected.current = false;
      };
    }

    if (!isAuthenticated && isConnected.current) {
      socketService.disconnect();
      isConnected.current = false;
    }
  }, [isAuthenticated, dispatch]);

  // Join case room for real-time messages
  const joinCase = useCallback((caseId) => {
    socketService.joinCaseRoom(caseId);
  }, []);

  // Leave case room
  const leaveCase = useCallback((caseId) => {
    socketService.leaveCaseRoom(caseId);
  }, []);

  // Update presence status
  const updateStatus = useCallback((status) => {
    socketService.updateStatus(status);
  }, []);

  return {
    isConnected: socketService.isConnected(),
    joinCase,
    leaveCase,
    updateStatus,
    socket: socketService,
  };
};

export default useSocket;
