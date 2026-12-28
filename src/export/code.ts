import type { Take } from "../format/schema";
import type { SvgOptions } from "./options";
import { toSvg } from "./svg";

const START_IN_VIEW = `(s=>{s.classList.add("wait");new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){s.classList.replace("wait","play");o.disconnect()}},{threshold:.4}).observe(s)})(document.currentScript.previousElementSibling)`;

/** Code to paste into a page. Only `view` needs a script. */
export function toHtml(take: Take, options: Partial<SvgOptions>): string {
  const svg = toSvg(take, options);
  if (options.play !== "view") return svg;
  return `${svg}<script>${START_IN_VIEW}</script>`;
}

/** The same as a React component in TypeScript, with no dependencies. */
export function toReact(take: Take, options: Partial<SvgOptions>): string {
  const svg = JSON.stringify(toSvg(take, options));
  const name = componentName(take.name);
  return options.play === "view" ? reactInView(name, svg) : reactPlain(name, svg);
}

function componentName(text: string): string {
  const words = text.split(/[^a-z0-9]+/i).filter(Boolean);
  const name = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
  return /^[a-z]/i.test(name) ? name : `Drawing${name}`;
}

const reactPlain = (name: string, svg: string) => `import type { ComponentProps } from "react";

const svg = ${svg};

export function ${name}(props: ComponentProps<"span">) {
  return <span {...props} dangerouslySetInnerHTML={{ __html: svg }} />;
}
`;
const reactInView = (name: string, svg: string) => `"use client";
import { useEffect, useRef, type ComponentProps } from "react";

const svg = ${svg};
const html = { __html: svg };

export function ${name}(props: ComponentProps<"span">) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector("svg");
    if (!el) return;
    el.classList.add("wait");
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      el.classList.replace("wait", "play");
      seen.disconnect();
    }, { threshold: 0.4 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return <span {...props} ref={ref} dangerouslySetInnerHTML={html} />;
}
`;
