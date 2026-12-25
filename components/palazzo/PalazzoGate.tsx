'use client';
import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ReactNode } from 'react';

const Palazzo = dynamic(() => import('./Palazzo'), { ssr: false });

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { document.documentElement.classList.remove('in-palazzo'); document.getElementById('palazzo-plan')?.removeAttribute('inert'); console.error('The 3D building could not be drawn; showing the plan instead.', e); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Mounts the 3D building over the server-rendered plan when WebGL works; otherwise the plan stays. `?plan` forces the plan. */
export default function PalazzoGate() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).has('plan')) return;
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    setOk(true);
    document.documentElement.classList.add('in-palazzo');
    return () => document.documentElement.classList.remove('in-palazzo');
  }, []);
  return ok ? <Boundary><Palazzo /></Boundary> : null;
}
