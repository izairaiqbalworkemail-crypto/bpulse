"use client";

import { useEffect, useState } from "react";
import { Book } from "./bits";
import s from "./Sticky.module.css";

/** A slim "Book a call" for the phone, once the first screen has passed and until the form is in view. */
export function Sticky() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const form = document.getElementById("call");
    let raf = 0;
    const read = () => {
      raf = 0;
      const formTop = form ? form.getBoundingClientRect().top : Infinity;
      setShow(window.scrollY > window.innerHeight * 0.7 && formTop > window.innerHeight * 0.8);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      window.removeEventListener("scroll", queue);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div className={s.bar} data-show={show ? "" : undefined} inert={!show}>
      <Book size="s" className={s.button} />
    </div>
  );
}
