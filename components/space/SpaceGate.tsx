'use client';
import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ReactNode } from 'react';

const Space = dynamic(() => import('./Space'), { ssr: false });

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { document.documentElement.classList.remove('in-space'); document.getElementById('space-plan')?.removeAttribute('inert'); console.error('The 3D world could not be drawn; showing the plan instead.', e); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Mounts the 3D world over the server-rendered plan when WebGL works; otherwise the plan stays. `?plan` forces the plan. */
export default function SpaceGate() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).has('plan')) return;
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    setOk(true);
    document.documentElement.classList.add('in-space');
    return () => document.documentElement.classList.remove('in-space');
  }, []);
  return ok ? <Boundary><Space /></Boundary> : null;
}
