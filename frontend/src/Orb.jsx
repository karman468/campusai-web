// Three.js hero: wireframe red neural orb + orbiting "document" particles. Reacts to mouse and scroll.
import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Orb() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current, mobile = innerWidth < 768;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(50, el.clientWidth / el.clientHeight, 0.1, 100); cam.position.z = 6;
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: !mobile });
    r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2)); r.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(r.domElement);
    const group = new THREE.Group(); scene.add(group);
    group.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, mobile ? 2 : 3),
      new THREE.MeshBasicMaterial({ color: 0xff0033, wireframe: true, transparent: true, opacity: 0.55 })));
    group.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xb00020, transparent: true, opacity: 0.35 })));
    const pages = new THREE.Group(), n = mobile ? 24 : 70, geo = new THREE.PlaneGeometry(0.22, 0.3);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat), a = Math.random() * 6.28, rad = 2.3 + Math.random() * 1.6;
      m.position.set(Math.cos(a) * rad, (Math.random() - 0.5) * 3, Math.sin(a) * rad);
      m.rotation.set(Math.random() * 3, Math.random() * 3, 0); pages.add(m);
    }
    group.add(pages);
    const mouse = { x: 0, y: 0 }; let scroll = 0, raf;
    const mv = (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; };
    const sc = () => (scroll = scrollY / innerHeight);
    addEventListener("mousemove", mv); addEventListener("scroll", sc);
    const tick = () => {
      group.rotation.y += (mouse.x * 1.2 + scroll - group.rotation.y) * 0.04 + 0.002;
      group.rotation.x += (mouse.y * 0.8 - group.rotation.x) * 0.04;
      pages.rotation.y += 0.004; group.scale.setScalar(1 + Math.sin(Date.now() / 900) * 0.03 - scroll * 0.25);
      r.render(scene, cam); raf = requestAnimationFrame(tick);
    };
    tick();
    const rs = () => { r.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); };
    addEventListener("resize", rs);
    return () => { cancelAnimationFrame(raf); removeEventListener("mousemove", mv); removeEventListener("scroll", sc);
      removeEventListener("resize", rs); r.dispose(); el.removeChild(r.domElement); };
  }, []);
  return <div ref={ref} className="absolute inset-0" aria-hidden="true" />;
}
