import { useEffect, useCallback, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import socketService from "../../services/socket.service";
import {
  caseReceived,
  caseUpdatedRealtime,
  fetchMyCases,
  fetchCases,
  fetchUnassignedCases,
} from "../redux/actions/caseActions";
import { showToast } from "../redux/actions/uiActions";

export const useSocket = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { filters } = useSelector((state) => state.cases);
  const isConnected = useRef(false);
  const filtersRef = useRef(filters);
  const userRef = useRef(user);
  const reloadTimeoutRef = useRef(null);

  // Keep refs in sync
  useEffect(() => {
    filtersRef.current = filters;
    userRef.current = user;
  }, [filters, user]);

  // Cleanup reload timeout on unmount
  useEffect(() => {
    return () => {
      if (reloadTimeoutRef.current) {
        clearTimeout(reloadTimeoutRef.current);
      }
    };
  }, []);

  // Helper to reload cases based on current filter (debounced to prevent rapid reloads)
  const reloadCases = useCallback(() => {
    // Clear any pending reload
    if (reloadTimeoutRef.current) {
      clearTimeout(reloadTimeoutRef.current);
    }

    // Debounce: wait 300ms before reloading to batch rapid events
    reloadTimeoutRef.current = setTimeout(() => {
      const currentFilter = filtersRef.current?.assignee;
      switch (currentFilter) {
        case "mine":
          dispatch(fetchMyCases());
          break;
        case "unassigned":
          dispatch(fetchUnassignedCases());
          break;
        default:
          dispatch(fetchCases());
      }
    }, 300);
  }, [dispatch]);

  // Connect on mount if authenticated
  useEffect(() => {
    if (isAuthenticated && !isConnected.current) {
      socketService.connect(); // No token needed - uses cookies
      isConnected.current = true;

      // Set up global event handlers with null safety
      const unsubCaseCreated = socketService.onCaseCreated((data) => {
        if (!data) return;
        dispatch(caseReceived(data));
        if (data.caseNumber) {
          dispatch(showToast(`New case: ${data.caseNumber}`, "info"));
        }
      });

      const unsubCaseUpdated = socketService.onCaseUpdated((data) => {
        if (!data) return;
        dispatch(caseUpdatedRealtime(data));
      });

      const unsubCaseAssigned = socketService.onCaseAssigned((data) => {
        if (!data) return;
        // Reload cases since assignment affects who sees what
        reloadCases();
        if (data.caseNumber) {
          dispatch(showToast(`Case ${data.caseNumber} assigned`, "info"));
        }
      });

      const unsubCaseEscalated = socketService.onCaseEscalated((data) => {
        if (!data) return;
        // Reload cases to get updated list (removes from agent, adds to GRO)
        reloadCases();
        const reason = data.reason ? `: ${data.reason}` : "";
        if (data.caseNumber) {
          dispatch(showToast(`Case ${data.caseNumber} escalated${reason}`, "warning"));
        }
      });

      const unsubNotification = socketService.onNotification((data) => {
        if (!data?.message) return;
        dispatch(showToast(data.message, data.type || "info"));
      });

      const unsubSLAWarning = socketService.onSLAWarning((data) => {
        if (!data?.caseNumber) return;
        dispatch(showToast(`SLA warning: Case ${data.caseNumber}`, "warning"));
      });

      const unsubSLABreach = socketService.onSLABreach((data) => {
        if (!data?.caseNumber) return;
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
  }, [isAuthenticated, dispatch, reloadCases]);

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
