// The final section may be shorter than the viewport. Use the same rule for
// portable documents, hosted pages and independently scrolling previews.
export function observeSections(
  sections: ReadonlyArray<HTMLElement>,
  select: (index: number) => void,
  container?: HTMLElement,
) {
  const scroller = container ?? document.documentElement;
  const target = container ?? window;
  function update() {
    const top = container?.getBoundingClientRect().top ?? 0;
    const end =
      scroller.scrollTop > 0 &&
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= 10;
    const index = end
      ? sections.length - 1
      : sections.findLastIndex((section) => section.getBoundingClientRect().top <= top + 40);
    select(Math.max(0, index));
  }
  const observer = new ResizeObserver(update);
  observer.observe(container ?? document.body);
  for (const section of sections) {
    observer.observe(section);
  }
  update();
  target.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  return () => {
    observer.disconnect();
    target.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
  };
}
