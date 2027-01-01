import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float } from "@react-three/drei";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import * as THREE from "three";
import {
  ArrowDown, ArrowRight, ArrowUpRight, AudioLines, Menu, ShieldCheck, Waves, X
} from "lucide-react";

const GOLD = "#c6a66a";

function Headphones({ cursorTilt = true }) {
  const root = useRef();
  const pointer = useRef(new THREE.Vector2(0, 0));
  const target = useRef(new THREE.Vector2(0, 0));
  const { viewport } = useThree();

  useEffect(() => {
    if (!cursorTilt) return undefined;
    const onMove = (event) => {
      target.current.x = (event.clientX / window.innerWidth - 0.5) * 0.62;
      target.current.y = (event.clientY / window.innerHeight - 0.5) * 0.32;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [cursorTilt]);

  useFrame((_, delta) => {
    if (!root.current || !cursorTilt) return;
    pointer.current.lerp(target.current, 1 - Math.exp(-delta * 3));
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, pointer.current.x, 3, delta);
    root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, -pointer.current.y, 3, delta);
  });

  const shell = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#171717", roughness: 0.31, metalness: 0.42
  }), []);
  const cushion = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#080808", roughness: 0.83, metalness: 0.04
  }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({
    color: GOLD, roughness: 0.29, metalness: 0.78
  }), []);

  return (
    <group ref={root} scale={Math.min(1, viewport.width / 7.5)}>
      {/* A continuous arch-shaped band, open at the bottom so it joins both earcups. */}
      <mesh position={[0, 0.65, 0]} material={shell}>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.12, -0.62, 0),
          new THREE.Vector3(-1.12, -0.05, 0),
          new THREE.Vector3(-0.94, 0.48, 0),
          new THREE.Vector3(-0.55, 0.78, 0),
          new THREE.Vector3(0, 0.86, 0),
          new THREE.Vector3(0.55, 0.78, 0),
          new THREE.Vector3(0.94, 0.48, 0),
          new THREE.Vector3(1.12, -0.05, 0),
          new THREE.Vector3(1.12, -0.62, 0),
        ]), 64, 0.105, 12, false]} />
      </mesh>
      <mesh position={[0, 0.65, -0.055]} material={cushion}>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.04, -0.56, 0),
          new THREE.Vector3(-1.04, -0.06, 0),
          new THREE.Vector3(-0.86, 0.38, 0),
          new THREE.Vector3(-0.5, 0.67, 0),
          new THREE.Vector3(0, 0.74, 0),
          new THREE.Vector3(0.5, 0.67, 0),
          new THREE.Vector3(0.86, 0.38, 0),
          new THREE.Vector3(1.04, -0.06, 0),
          new THREE.Vector3(1.04, -0.56, 0),
        ]), 56, 0.065, 10, false]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.12, -0.22, 0]}>
          <mesh position={[0, 0.25, 0]} rotation={[0, 0, -side * 0.12]} material={gold}>
            <cylinderGeometry args={[0.095, 0.095, 0.2, 20]} />
          </mesh>
          <mesh position={[0, -0.05, 0]} rotation={[0, 0, -side * 0.08]} material={shell}>
            <capsuleGeometry args={[0.39, 0.42, 6, 24]} />
          </mesh>
          <mesh position={[0, -0.05, 0.115]} material={gold}>
            <torusGeometry args={[0.325, 0.018, 10, 40]} />
          </mesh>
          <mesh position={[0, -0.05, 0.14]} scale={[0.88, 0.88, 0.65]} material={cushion}>
            <sphereGeometry args={[0.36, 24, 18]} />
          </mesh>
          <mesh position={[0, -0.05, 0.21]} material={shell}>
            <cylinderGeometry args={[0.255, 0.255, 0.045, 36]} />
          </mesh>
          <mesh position={[0, -0.05, 0.237]} material={gold}>
            <torusGeometry args={[0.16, 0.008, 6, 36]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ProductScene({ progress, mode = "scroll" }) {
  const scene = useRef();
  const heroModels = useRef([]);
  const startTime = useRef(null);

  useFrame((state, delta) => {
    if (!scene.current) return;
    if (mode === "hero") {
      if (startTime.current === null) startTime.current = state.clock.elapsedTime;
      // The hero cluster turns on X/Y only. Side products reveal in a stagger.
      scene.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.12;
      scene.current.rotation.y += delta * 0.18;
      scene.current.rotation.z = 0;
      const scrollReveal = THREE.MathUtils.clamp(progress?.get?.() ?? 0, 0, 1);
      heroModels.current.forEach((model, index) => {
        if (!model) return;
        // Reveal each product in sequence as the visitor scrolls through the pinned hero.
        const start = index === 0 ? 0 : 0.18 + (index - 1) * 0.24;
        const reveal = index === 0 ? 1 : THREE.MathUtils.clamp((scrollReveal - start) / 0.22, 0, 1);
        const eased = 1 - Math.pow(1 - reveal, 3);
        const base = index === 0 ? 0.78 : 0.53;
        model.scale.setScalar(base * eased);
        model.position.y = (index === 0 ? 0.05 : (1 - index) * 0.72) + (1 - eased) * 0.34;
      });
    } else {
      const targetRotation = (progress?.get?.() ?? 0) * Math.PI * 2;
      scene.current.rotation.y = THREE.MathUtils.damp(scene.current.rotation.y, targetRotation, 4, delta);
    }
  });

  return (
    <>
      <color attach="background" args={["#0a0a0a"]} />
      <ambientLight intensity={0.52} />
      <spotLight position={[-4, 5, 4]} intensity={75} angle={0.55} penumbra={1} color="#fff1d4" />
      <spotLight position={[4, 2, -3]} intensity={95} angle={0.65} penumbra={1} color={GOLD} />
      <pointLight position={[0, -2, 3]} intensity={5} color={GOLD} />
      <group ref={scene}>
        {mode === "hero" ? (
          <>
            <group ref={(node) => { heroModels.current[0] = node; }} position={[1.18, 0.15, 0.35]}>
              <Float speed={1.05} rotationIntensity={0.025} floatIntensity={0.16}>
                <Headphones cursorTilt />
              </Float>
            </group>
            <group ref={(node) => { heroModels.current[1] = node; }} position={[1.48, -0.1, -0.55]}>
              <Float speed={0.8} rotationIntensity={0.02} floatIntensity={0.12}>
                <Headphones cursorTilt={false} />
              </Float>
            </group>
            <group ref={(node) => { heroModels.current[2] = node; }} position={[0.82, -0.28, -1.25]}>
              <Float speed={1.15} rotationIntensity={0.02} floatIntensity={0.14}>
                <Headphones cursorTilt={false} />
              </Float>
            </group>
          </>
        ) : (
          <Float speed={1.05} rotationIntensity={0.015} floatIntensity={0.16}>
            <Headphones cursorTilt={false} />
          </Float>
        )}
      </group>
      <ContactShadows position={[0, -2, 0]} opacity={0.22} scale={4.5} blur={2.5} far={4} />
      <Environment preset="city" />
    </>
  );
}

const features = [
  { number: "01", eyebrow: "ACOUSTIC ARCHITECTURE", title: "Hear what silence sounds like.", body: "Adaptive noise cancellation helps quiet the world around you, leaving room for the details that matter.", stat: "ANC", statLabel: "ADAPTIVE NOISE CONTROL", icon: AudioLines },
  { number: "02", eyebrow: "PRECISION ENGINEERED", title: "Every note. Exactly as intended.", body: "Custom-tuned acoustic drivers bring out depth, texture and space in every recording.", stat: "40 mm", statLabel: "ACOUSTIC DRIVER DESIGN", icon: Waves },
  { number: "03", eyebrow: "ALL-DAY COMFORT", title: "Disappear into your own world.", body: "Pressure-conscious cushions, a lightweight frame and considered materials make long listening feel effortless.", stat: "40 hrs", statLabel: "TARGET LISTENING TIME", icon: ShieldCheck },
];

function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="absolute top-0 z-30 flex w-full items-center justify-between px-6 py-6 md:px-12">
      <a href="#" aria-label="NOIR home" className="display text-xl font-bold tracking-[0.2em]">NOIR<span className="gold">.</span></a>
      <nav className="hidden items-center gap-9 text-[10px] uppercase tracking-[0.16em] text-white/60 md:flex">
        <a className="transition hover:text-white" href="#experience">Experience</a>
        <a className="transition hover:text-white" href="#details">Technology</a>
        <a className="transition hover:text-white" href="#purchase">Discover</a>
      </nav>
      <a href="#purchase" className="hidden items-center gap-3 border border-white/15 px-5 py-3 text-[10px] uppercase tracking-[0.14em] transition hover:border-[#c6a66a] hover:text-[#c6a66a] md:flex">
        Explore the collection <ArrowUpRight size={14} />
      </a>
      <button onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="text-white md:hidden">
        {open ? <X /> : <Menu />}
      </button>
      {open && <nav className="absolute left-0 top-full flex w-full flex-col gap-6 border-y border-white/10 bg-[#0a0a0a] p-8 text-sm md:hidden">
        <a onClick={close} href="#experience">Experience</a><a onClick={close} href="#details">Technology</a><a onClick={close} href="#purchase">Discover</a>
      </nav>}
    </header>
  );
}

function FeatureCard({ feature }) {
  const Icon = feature.icon;
  return (
    <motion.article initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.65 }} className="glass relative flex min-h-[245px] flex-col justify-between p-6 md:min-h-[275px] md:p-8">
      <div className="flex items-center justify-between">
        <span className="text-[10px] tracking-[0.22em] text-white/40">{feature.number} / 03</span>
        <Icon size={19} strokeWidth={1.3} className="gold" />
      </div>
      <div className="mt-10">
        <p className="mb-3 text-[9px] tracking-[0.2em] text-[#c6a66a]">{feature.eyebrow}</p>
        <h3 className="display text-2xl leading-tight md:text-3xl">{feature.title}</h3>
        <p className="mt-4 max-w-sm text-sm leading-6 text-white/50">{feature.body}</p>
      </div>
      <div className="mt-8 border-t border-white/10 pt-5">
        <p className="display text-2xl">{feature.stat}</p>
        <p className="mt-1 text-[9px] tracking-[0.16em] text-white/35">{feature.statLabel}</p>
      </div>
    </motion.article>
  );
}

export default function App() {
  const storyRef = useRef(null);
  const heroRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState(false);
  const { scrollYProgress: pageProgress } = useScroll();
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ["start start", "end end"] });
  const { scrollYProgress } = useScroll({ target: storyRef, offset: ["start start", "end end"] });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 55, damping: 22, mass: 0.45 });
  const themeBlend = useTransform(pageProgress, [0, 0.25, 0.62, 0.88, 1], [0, 0, 0.72, 1, 1]);
  const pageBackground = useTransform(themeBlend, [0, 1], ["#0a0a0a", "#f1eee7"]);
  const pageForeground = useTransform(themeBlend, [0, 1], ["#f4f0e8", "#171613"]);
  const themeBar = useSpring(pageProgress, { stiffness: 80, damping: 24 });
  const progressTrackColor = useTransform(themeBlend, [0, 1], ["rgba(198,166,106,.55)", "rgba(35,32,26,.35)"]);
  const progressFillColor = useTransform(themeBlend, [0, 1], ["#c6a66a", "#24221e"]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <motion.main style={{ backgroundColor: pageBackground, color: pageForeground }} className="relative overflow-clip">
      <motion.div aria-hidden="true" className="pointer-events-none fixed left-1/2 top-1/2 z-[60] hidden h-px w-28 -translate-x-1/2 -translate-y-1/2 md:block" style={{ backgroundColor: progressTrackColor }}>
        <motion.div className="absolute left-0 top-0 h-[2px] w-full origin-left" style={{ scaleX: themeBar, backgroundColor: progressFillColor }} />
      </motion.div>
      <motion.div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" style={{ backgroundColor: "#f1eee7", opacity: themeBlend }} />
      <div className="relative z-[1]">
      <Header />
      <section ref={heroRef} className="relative h-[220vh]">
        <div className="sticky top-0 flex h-[100svh] min-h-[680px] max-h-[1100px] items-center overflow-hidden">
        <div className="grain" />
        <div className="pointer-events-none absolute left-1/2 top-[46%] h-[430px] w-[430px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-[100px] sm:h-[570px] sm:w-[570px] md:h-[700px] md:w-[700px]" style={{ background: "radial-gradient(circle, #c6a66a 0%, rgba(198,166,106,.22) 35%, transparent 70%)" }} />
        <div className="relative z-[3] mt-8 grid w-full max-w-[1440px] grid-cols-12 items-center px-6 md:px-12">
          <div className="col-span-12 text-center md:col-span-6 md:text-left">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} className="mb-7 text-[9px] uppercase tracking-[0.24em] text-[#c6a66a] md:text-[11px]">A new standard in personal audio</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15 }} className="display text-6xl font-medium leading-[0.92] tracking-[-0.07em] sm:text-8xl md:text-[116px]">
            Silence is<br /><span className="text-white/40">a luxury.</span>
          </motion.h1>
          </div>
          <div className="col-span-12 hidden md:block md:col-span-6" />
        </div>
        <div className="absolute inset-y-0 right-0 z-[2] w-full md:w-7/12">
          <Canvas dpr={[1, 1.25]} camera={{ position: [0, 0, 6.2], fov: 38 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; }}>
            <Suspense fallback={null}><ProductScene mode="hero" progress={reducedMotion ? { get: () => 1 } : heroProgress} /></Suspense>
          </Canvas>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-56 bg-gradient-to-t from-[#0a0a0a] to-transparent" />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }} className="absolute bottom-12 z-[5] flex w-full flex-col items-center gap-5 px-6 text-center">
          <p className="max-w-xs text-xs leading-6 text-white/50">An uncompromising listening experience.<br />Crafted for the moments that matter.</p>
          <a href="#experience" className="flex items-center gap-3 text-[9px] uppercase tracking-[0.2em] text-[#c6a66a]">Enter the experience <ArrowDown size={14} /></a>
        </motion.div>
        </div>
      </section>

      <section id="experience" ref={storyRef} className="relative">
        <div className="relative md:h-[300vh]">
          <div className="relative md:sticky md:top-0 md:flex md:h-screen md:items-center md:overflow-hidden">
            <div className="absolute inset-0 hidden md:block">
              <Canvas dpr={[1, 1.25]} camera={{ position: [0, 0, 5.6], fov: 38 }} gl={{ antialias: false, powerPreference: "high-performance" }}>
                <Suspense fallback={null}><ProductScene progress={reducedMotion ? { get: () => 0 } : smoothProgress} /></Suspense>
              </Canvas>
            </div>
            <div className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-12 px-6 py-24 md:grid-cols-2 md:gap-8 md:px-12 md:py-0">
              <div className="flex flex-col justify-center">
                <span className="mb-5 text-[10px] tracking-[0.2em] text-[#c6a66a]">THE NOIR PHILOSOPHY</span>
                <h2 className="display max-w-xl text-5xl leading-[1.02] tracking-[-0.06em] md:text-7xl">Designed to<br /><span className="text-white/35">disconnect.</span><br />Built to feel<br />everything.</h2>
                <p className="mt-6 max-w-sm text-sm leading-7 text-white/45">Precision engineering meets understated luxury. Every surface, every frequency, every detail has a reason to exist.</p>
              </div>
              <div className="flex flex-col justify-center gap-4 md:pl-16">{features.map((feature) => <FeatureCard key={feature.number} feature={feature} />)}</div>
            </div>
          </div>
        </div>
      </section>

      <section id="details" className="relative px-6 py-28 md:px-12 md:py-40">
        <div className="gold-line mb-16 h-px w-full opacity-50" />
        <div className="mx-auto grid max-w-[1440px] gap-12 md:grid-cols-2 md:items-end">
          <div><p className="mb-6 text-[10px] tracking-[0.22em] text-[#c6a66a]">LESS, BUT BETTER.</p><h2 className="display text-5xl leading-[1.02] tracking-[-0.06em] md:text-8xl">Nothing<br />unnecessary.</h2></div>
          <div className="md:justify-self-end"><p className="max-w-md text-sm leading-7 text-white/50">No excess. No distractions. Just considered materials, intentional engineering and an acoustic signature designed to bring you closer to the music.</p><a href="#purchase" className="mt-8 inline-flex items-center gap-3 border-b border-[#c6a66a]/60 pb-3 text-xs text-[#c6a66a] transition hover:border-[#c6a66a]">Discover the details <ArrowRight size={15} /></a></div>
        </div>
      </section>

      <section id="purchase" className="relative overflow-hidden px-6 pb-24 md:px-12 md:pb-32">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden border border-white/10 bg-[#0e0d0b] px-6 py-20 text-center md:py-32">
          <div className="pointer-events-none absolute inset-0 opacity-20" style={{ background: "radial-gradient(ellipse at 50% 110%, #9b793d 0%, transparent 60%)" }} />
          <div className="relative"><p className="mb-6 text-[10px] tracking-[0.25em] text-[#c6a66a]">YOUR WORLD. YOUR FREQUENCY.</p><h2 className="display text-5xl tracking-[-0.06em] md:text-8xl">Listen differently.</h2><p className="mx-auto mt-6 max-w-md text-sm leading-7 text-white/45">Experience sound with intention. Meet the next chapter of personal audio.</p><button onClick={() => setCheckoutMessage(true)} className="mt-10 inline-flex items-center gap-4 bg-[#c6a66a] px-7 py-4 text-xs font-semibold text-[#0a0a0a] transition hover:bg-[#e0c58e]">Discover NOIR <ArrowUpRight size={15} /></button>{checkoutMessage && <p role="status" className="mt-5 text-xs text-white/60">Concept preview — connect this button to your product or checkout page.</p>}</div>
        </div>
      </section>

      <footer className="flex flex-col gap-5 border-t border-white/10 px-6 py-8 text-[10px] tracking-[0.12em] text-white/35 md:flex-row md:items-center md:justify-between md:px-12">
        <a href="#" className="display text-sm font-bold tracking-[0.2em] text-white">NOIR<span className="gold">.</span></a><p>ENGINEERED FOR THE EXPERIENCE.</p><p>© {new Date().getFullYear()} NOIR AUDIO. CONCEPT DESIGN.</p>
      </footer>
      </div>
    </motion.main>
  );
}
