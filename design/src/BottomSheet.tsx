import { Drawer } from '@base-ui/react/drawer';
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { CaretUpIcon } from '@phosphor-icons/react/CaretUp';
import { XIcon } from '@phosphor-icons/react/X';
import { useState, type ReactNode } from 'react';
import { useMessages } from './locale.js';
import { usePortal } from './usePortal.js';

export type BottomSheetSnapPoint = number | `${number}px` | `${number}rem`;
export type BottomSheetProps = {
  children: ReactNode;
  className?: string;
  container?: Drawer.Portal.Props['container'];
  dismissible?: boolean;
  modal?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSnapPointChange?: (point: BottomSheetSnapPoint) => void;
  open?: boolean;
  snapPoint?: BottomSheetSnapPoint;
  snapPoints?: ReadonlyArray<BottomSheetSnapPoint>;
  snapToSequentialPoints?: boolean;
  summary?: ReactNode;
  title: ReactNode;
};
const defaults = [0.25, 0.5, 1];
export function BottomSheet({
  children,
  className,
  container,
  dismissible = true,
  modal = true,
  onOpenChange,
  onSnapPointChange,
  open,
  snapPoint,
  snapPoints = defaults,
  snapToSequentialPoints,
  summary,
  title,
}: BottomSheetProps) {
  const m = useMessages();
  const portal = usePortal();
  const points = snapPoints.length ? snapPoints : defaults;
  const [local, setLocal] = useState(points[0]);
  const point = snapPoint ?? (points.includes(local) ? local : points[0]);
  const index = points.indexOf(point);
  const full = index === points.length - 1;
  function update(next: BottomSheetSnapPoint) {
    if (snapPoint === undefined) {
      setLocal(next);
    }
    onSnapPointChange?.(next);
  }
  return (
    <Drawer.Root
      defaultOpen={open === undefined}
      disablePointerDismissal={!dismissible}
      modal={modal}
      onOpenChange={(next, event) => {
        if (!next && !dismissible) {
          event.cancel();
          return;
        }
        onOpenChange?.(next);
      }}
      onSnapPointChange={(next, event) => {
        if (next === null) {
          if (!dismissible) {
            event.cancel();
            update(points[0]);
          }
        } else {
          update(next as BottomSheetSnapPoint);
        }
      }}
      open={open}
      snapPoint={point}
      snapPoints={[...points]}
      snapToSequentialPoints={snapToSequentialPoints}
    >
      <span hidden ref={portal.trigger} />
      <Drawer.Portal className="nkzw-portal" container={container ?? portal.container}>
        {modal && (
          <Drawer.Backdrop className="nkzw-backdrop" data-contained={!!container || undefined} />
        )}
        <Drawer.Viewport className="nkzw-sheet-view" data-contained={!!container || undefined}>
          <Drawer.Popup
            className={className ? 'nkzw-bottom-sheet ' + className : 'nkzw-bottom-sheet'}
            initialFocus={modal ? undefined : false}
          >
            <div className="nkzw-sheet-head">
              <div className="nkzw-sheet-title">
                <Drawer.Title>{title}</Drawer.Title>
                {points.length > 1 && (
                  <button
                    aria-label={full ? m.previousStep : m.nextStep}
                    className="nkzw-button"
                    onClick={() => update(points[full ? 0 : index + 1])}
                    type="button"
                  >
                    {full ? <CaretDownIcon aria-hidden /> : <CaretUpIcon aria-hidden />}
                  </button>
                )}
                {dismissible && (
                  <Drawer.Close aria-label={m.close} className="nkzw-button" data-variant="quiet">
                    <XIcon aria-hidden />
                  </Drawer.Close>
                )}
              </div>
              {summary}
            </div>
            <Drawer.Content className="nkzw-sheet-body">{children}</Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
