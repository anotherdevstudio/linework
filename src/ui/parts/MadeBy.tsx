import mark from "./anotherdevstudio.svg";

/** The studio's mark and wordmark, as on anotherdevstudio.com. */
export const MadeBy = () => (
  <a
    className="made"
    href="https://anotherdevstudio.com/"
    target="_blank"
    rel="noopener"
    aria-label="Made by anotherdevstudio"
  >
    <span className="made-by">Made by</span>
    <span className="made-mark">
      <img src={mark} alt="" width="18" height="18" />
    </span>
    <span className="made-name">
      another<span>dev</span>studio
    </span>
  </a>
);
