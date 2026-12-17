/** jsdom gives the top-level window a fixed 1024px viewport. Use the
 * browser's own media-query implementation in a frame of the requested
 * size, so the test exercises the actual breakpoints in the component. */
let restore: (() => void) | undefined;

export function setMediaViewport(width: number, height: number) {
  restore?.();
  const frame = document.createElement('iframe');
  frame.width = String(width);
  frame.height = String(height);
  frame.setAttribute('aria-hidden', 'true');
  document.body.appendChild(frame);
  const viewport = frame.contentWindow!;
  const media = jest
    .spyOn(window, 'matchMedia')
    .mockImplementation(viewport.matchMedia.bind(viewport));
  restore = () => {
    media.mockRestore();
    frame.remove();
    restore = undefined;
  };
}

afterEach(() => restore?.());
