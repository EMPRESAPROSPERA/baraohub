import { useState, useCallback, useRef } from 'react';

// Define generic type for application state
export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function useHistory<T>(initialPresent: T) {
  const [state, setState] = useState<HistoryState<T>>({
    past: [],
    present: initialPresent,
    future: [],
  });

  // Ref to control debounce (group rapid changes)
  const lastSaveTime = useRef<number>(0);

  // Undo function
  const undo = useCallback(() => {
    setState((currentState) => {
      const { past, present, future } = currentState;
      if (past.length === 0) return currentState;

      const previous = past[past.length - 1];
      const newPast = past.slice(0, past.length - 1);

      return {
        past: newPast,
        present: previous,
        future: [present, ...future],
      };
    });
  }, []);

  // Redo function
  const redo = useCallback(() => {
    setState((currentState) => {
      const { past, present, future } = currentState;
      if (future.length === 0) return currentState;

      const next = future[0];
      const newFuture = future.slice(1);

      return {
        past: [...past, present],
        present: next,
        future: newFuture,
      };
    });
  }, []);

  // Function to add new state (with smart debounce like Divi)
  const pushState = useCallback((newPresent: T) => {
    const now = Date.now();
    const timeSinceLastSave = now - lastSaveTime.current;

    // If change was too fast (< 1s), update current "present"
    // instead of creating a new history point (replacement).
    // This avoids history spam when dragging sliders.
    if (timeSinceLastSave < 1000) {
        setState((currentState) => ({
            ...currentState,
            present: newPresent
        }));
    } else {
        setState((currentState) => {
            const { past, present } = currentState;
            return {
                past: [...past, present],
                present: newPresent,
                future: [], // Clear future on new change
            };
        });
    }
    lastSaveTime.current = now;
  }, []);

  // Function to directly set state without history (programmatic updates)
  const setPresent = useCallback((newPresent: T) => {
     setState((currentState) => ({
        ...currentState,
        present: newPresent
     }));
  }, []);

  return {
    state: state.present,
    pushState,
    setPresent,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    history: state 
  };
}
