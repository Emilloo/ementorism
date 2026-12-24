import React from 'react';

interface SmoothScrollStageProps {
  /** Unique identifier of the active tab or view */
  viewKey: string;
  /** Ordinal index used to determine scroll direction (down vs up) */
  index: number;
  /** Compact mode for nested tab groups inside cards/sections */
  compact?: boolean;
  children: React.ReactNode;
}

interface SnapshotData {
  id: number;
  clone: HTMLElement;
  direction: 'down' | 'up';
  outgoingHeight: number;
  viewportHeight: number;
  savedScrollY: number;
}

interface SmoothScrollStageState {
  transition: SnapshotData | null;
}

const SCROLL_DURATION_MS = 400;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function syncFormStateToClone(source: HTMLElement, clone: HTMLElement) {
  const srcInputs = source.querySelectorAll('input, textarea, select');
  const cloneInputs = clone.querySelectorAll('input, textarea, select');

  srcInputs.forEach((node, idx) => {
    const target = cloneInputs[idx];
    if (!target) return;
    if (node instanceof HTMLInputElement && target instanceof HTMLInputElement) {
      target.checked = node.checked;
      target.setAttribute('value', node.value);
      target.value = node.value;
    } else if (node instanceof HTMLTextAreaElement && target instanceof HTMLTextAreaElement) {
      target.textContent = node.value;
      target.value = node.value;
    } else if (node instanceof HTMLSelectElement && target instanceof HTMLSelectElement) {
      target.value = node.value;
    }
  });

  // Strip IDs from the exiting inert clone so active view IDs stay unique in DOM
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
}

/**
 * Transitions between tab panels with smooth vertical page-style scrolling.
 * Pairs CSS `scroll-behavior: smooth` (`.th-scroll-stage`) with a smooth 60fps
 * cubic-eased scroll step so switching tabs visibly scrolls cleanly in both directions.
 */
export class SmoothScrollStage extends React.Component<
  SmoothScrollStageProps,
  SmoothScrollStageState
> {
  private containerRef = React.createRef<HTMLDivElement>();
  private outgoingSlotRef = React.createRef<HTMLDivElement>();
  private liveSlotRef = React.createRef<HTMLDivElement>();
  private liveContentRef = React.createRef<HTMLDivElement>();
  private nextTransitionId = 1;
  private activeTransitionId = 0;
  private rafId: number | null = null;
  private fallbackTimer: number | null = null;

  constructor(props: SmoothScrollStageProps) {
    super(props);
    this.state = { transition: null };
  }

  componentWillUnmount() {
    this.clearTimers();
  }

  private clearTimers() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  getSnapshotBeforeUpdate(prevProps: SmoothScrollStageProps): SnapshotData | null {
    if (prevProps.viewKey === this.props.viewKey) {
      return null;
    }

    const liveEl = this.liveContentRef.current;
    if (!liveEl) return null;

    const rect = liveEl.getBoundingClientRect();
    const outgoingHeight = Math.max(240, liveEl.offsetHeight);
    const availableViewport = Math.max(
      320,
      window.innerHeight - Math.max(0, rect.top) - 16,
    );
    const viewportHeight = this.props.compact
      ? Math.min(Math.max(outgoingHeight, 260), availableViewport)
      : availableViewport;

    const clone = liveEl.cloneNode(true) as HTMLElement;
    syncFormStateToClone(liveEl, clone);

    const savedScrollY = this.props.compact ? 0 : Math.max(0, window.scrollY);
    const direction: 'down' | 'up' = this.props.index >= prevProps.index ? 'down' : 'up';

    return {
      id: this.nextTransitionId++,
      clone,
      direction,
      outgoingHeight,
      viewportHeight,
      savedScrollY,
    };
  }

  componentDidUpdate(
    prevProps: SmoothScrollStageProps,
    prevState: SmoothScrollStageState,
    snapshot: SnapshotData | null,
  ) {
    if (snapshot && prevProps.viewKey !== this.props.viewKey) {
      this.clearTimers();
      this.setState({ transition: snapshot });
      return;
    }

    const transition = this.state.transition;
    if (!transition || prevState.transition?.id === transition.id) {
      return;
    }

    const sc = this.containerRef.current;
    const outSlot = this.outgoingSlotRef.current;
    const liveSlot = this.liveSlotRef.current;
    if (!sc || !outSlot || !liveSlot) {
      this.setState({ transition: null });
      return;
    }

    this.clearTimers();
    const currentId = transition.id;
    this.activeTransitionId = currentId;

    outSlot.innerHTML = '';
    outSlot.appendChild(transition.clone);

    if (!this.props.compact && transition.savedScrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }

    // Force synchronous layout so flex-ordered offsets are finalized before frame 0
    sc.style.scrollBehavior = 'auto';
    sc.scrollTop = 0;
    void sc.offsetHeight;

    const minSlotH = Math.max(transition.viewportHeight, transition.outgoingHeight);
    const rawLiveTop = liveSlot.offsetTop;
    const rawOutTop = outSlot.offsetTop;

    const startTop =
      transition.direction === 'down'
        ? transition.savedScrollY
        : (rawOutTop > 0 ? rawOutTop : transition.viewportHeight + 24) +
          transition.savedScrollY;

    const targetTop =
      transition.direction === 'down'
        ? rawLiveTop > 0
          ? rawLiveTop
          : minSlotH + 24
        : 0;

    sc.scrollTop = startTop;
    void sc.scrollTop;

    const finish = () => {
      if (this.activeTransitionId !== currentId) return;
      this.clearTimers();
      if (this.outgoingSlotRef.current) {
        this.outgoingSlotRef.current.innerHTML = '';
      }
      if (this.containerRef.current) {
        this.containerRef.current.style.scrollBehavior = 'smooth';
      }
      this.setState({ transition: null });
    };

    const startTime = performance.now();
    const delta = targetTop - startTop;

    const step = (now: number) => {
      if (this.activeTransitionId !== currentId) return;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / SCROLL_DURATION_MS);
      sc.scrollTop = startTop + delta * easeOutCubic(progress);

      if (progress < 1) {
        this.rafId = window.requestAnimationFrame(step);
      } else {
        finish();
      }
    };

    this.rafId = window.requestAnimationFrame(step);
    this.fallbackTimer = window.setTimeout(finish, SCROLL_DURATION_MS + 180);
  }

  render() {
    const { transition } = this.state;
    const isActive = Boolean(transition);
    const minSlotH = transition
      ? Math.max(transition.viewportHeight, transition.outgoingHeight)
      : undefined;

    return (
      <div
        ref={this.containerRef}
        className={isActive ? 'th-scroll-stage overflow-y-auto' : undefined}
        style={
          transition
            ? {
                height: `${transition.viewportHeight}px`,
                overflowY: 'auto',
                overflowX: 'hidden',
                scrollBehavior: 'smooth',
              }
            : undefined
        }
      >
        <div className={isActive ? 'relative flex flex-col gap-6' : undefined}>
          <div
            ref={this.outgoingSlotRef}
            aria-hidden="true"
            className={
              !transition
                ? 'hidden'
                : transition.direction === 'down'
                  ? 'order-1 pointer-events-none select-none'
                  : 'order-2 pointer-events-none select-none'
            }
            style={minSlotH ? { minHeight: `${minSlotH}px` } : undefined}
          />

          <div
            ref={this.liveSlotRef}
            className={
              !transition
                ? undefined
                : transition.direction === 'down'
                  ? 'order-2'
                  : 'order-1'
            }
            style={
              transition ? { minHeight: `${transition.viewportHeight}px` } : undefined
            }
          >
            <div ref={this.liveContentRef}>{this.props.children}</div>
          </div>
        </div>
      </div>
    );
  }
}
