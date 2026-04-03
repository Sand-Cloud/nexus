import { CelebrationType } from "./types";

const CONFETTI_COLORS = ["#FFD700", "#FF6B6B", "#4ECDC4", "#A78BFA", "#60A5FA", "#34D399"];

const PARTICLE_COUNTS: Record<CelebrationType, number> = {
	"first-points": 60,
	"level-up": 40,
	"milestone": 60,
	"goal-completion": 20,
};

const DURATIONS: Record<CelebrationType, number> = {
	"first-points": 4000,
	"level-up": 3000,
	"milestone": 4000,
	"goal-completion": 2000,
};

export function fireConfetti(type: CelebrationType): void {
	const count = PARTICLE_COUNTS[type];
	const duration = DURATIONS[type];

	const overlay = document.createElement("div");
	overlay.className = "nexus-confetti-overlay";

	for (let i = 0; i < count; i++) {
		const particle = document.createElement("div");
		particle.className = "nexus-confetti-particle";
		particle.style.setProperty("--x", `${Math.random() * 100}%`);
		particle.style.setProperty("--color", CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)] ?? "#FFD700");
		particle.style.setProperty("--size", `${8 + Math.random() * 6}px`);
		particle.style.setProperty("--duration", `${1.5 + Math.random() * 2.5}s`);
		particle.style.setProperty("--delay", `${Math.random() * 0.5}s`);
		particle.style.setProperty("--rotation", `${360 + Math.random() * 720}deg`);
		overlay.appendChild(particle);
	}

	document.body.appendChild(overlay);
	setTimeout(() => overlay.remove(), duration + 1000);
}

export function showCelebrationBanner(title: string, subtitle: string, duration = 3000): void {
	const banner = document.createElement("div");
	banner.className = "nexus-celebration-banner";

	const titleEl = document.createElement("div");
	titleEl.className = "nexus-banner-title";
	titleEl.textContent = title;
	banner.appendChild(titleEl);

	const subtitleEl = document.createElement("div");
	subtitleEl.className = "nexus-banner-subtitle";
	subtitleEl.textContent = subtitle;
	banner.appendChild(subtitleEl);

	document.body.appendChild(banner);

	setTimeout(() => {
		banner.classList.add("nexus-banner-fade-out");
		setTimeout(() => banner.remove(), 500);
	}, duration);
}

/** Play a short ascending chime using Web Audio API — no audio files needed. */
export function playCelebrationSound(): void {
	try {
		const ctx = new AudioContext();
		const frequencies = [523, 659, 784]; // C5, E5, G5

		frequencies.forEach((freq, i) => {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.value = freq;
			gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.1);
			gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.3);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(ctx.currentTime + i * 0.1);
			osc.stop(ctx.currentTime + i * 0.1 + 0.3);
		});

		setTimeout(() => void ctx.close(), 1000);
	} catch {
		// Audio not available — silent fallback
	}
}
