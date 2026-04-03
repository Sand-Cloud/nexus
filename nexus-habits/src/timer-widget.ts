export interface TimerWidgetResult {
	container: HTMLElement;
	getElapsedMinutes: () => number;
	isRunning: () => boolean;
	destroy: () => void;
}

export function createTimerWidget(
	parent: HTMLElement,
	onStop: (minutes: number) => void,
): TimerWidgetResult {
	const container = parent.createDiv({ cls: "nexus-timer-widget" });

	const ringContainer = container.createDiv({ cls: "nexus-timer-ring" });
	const svgNS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(svgNS, "svg");
	svg.setAttribute("viewBox", "0 0 120 120");
	svg.setAttribute("class", "nexus-timer-svg");
	ringContainer.appendChild(svg);

	// Background circle
	const bgCircle = document.createElementNS(svgNS, "circle");
	bgCircle.setAttribute("cx", "60");
	bgCircle.setAttribute("cy", "60");
	bgCircle.setAttribute("r", "52");
	bgCircle.setAttribute("class", "nexus-timer-ring-bg");
	svg.appendChild(bgCircle);

	// Animated progress circle
	const progressCircle = document.createElementNS(svgNS, "circle");
	progressCircle.setAttribute("cx", "60");
	progressCircle.setAttribute("cy", "60");
	progressCircle.setAttribute("r", "52");
	progressCircle.setAttribute("class", "nexus-timer-ring-progress");
	svg.appendChild(progressCircle);

	// Glow circle (pulsing)
	const glowCircle = document.createElementNS(svgNS, "circle");
	glowCircle.setAttribute("cx", "60");
	glowCircle.setAttribute("cy", "60");
	glowCircle.setAttribute("r", "52");
	glowCircle.setAttribute("class", "nexus-timer-ring-glow");
	svg.appendChild(glowCircle);

	const display = container.createDiv({ cls: "nexus-timer-display" });
	display.setText("00:00");

	const btn = container.createEl("button", {
		cls: "nexus-timer-button",
		text: "Start",
		attr: { type: "button" },
	});

	let running = false;
	let startTime = 0;
	let elapsedMs = 0;
	let intervalId: number | null = null;

	function formatTime(ms: number): string {
		const totalSeconds = Math.floor(ms / 1000);
		const minutes = Math.floor(totalSeconds / 60);
		const seconds = totalSeconds % 60;
		return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
	}

	function tick() {
		if (!running) return;
		elapsedMs = Date.now() - startTime;
		display.setText(formatTime(elapsedMs));
	}

	function start() {
		running = true;
		startTime = Date.now();
		elapsedMs = 0;
		intervalId = window.setInterval(tick, 200);
		btn.setText("Stop");
		container.addClass("nexus-timer-running");
		container.removeClass("nexus-timer-stopped");
	}

	function stop() {
		running = false;
		if (intervalId !== null) {
			window.clearInterval(intervalId);
			intervalId = null;
		}
		elapsedMs = Date.now() - startTime;
		display.setText(formatTime(elapsedMs));
		btn.setText("Start");
		container.removeClass("nexus-timer-running");
		container.addClass("nexus-timer-stopped");
		const minutes = Math.round(elapsedMs / 60000);
		onStop(minutes);
	}

	btn.addEventListener("click", () => {
		if (running) {
			stop();
		} else {
			start();
		}
	});

	return {
		container,
		getElapsedMinutes: () => Math.round(elapsedMs / 60000),
		isRunning: () => running,
		destroy: () => {
			if (intervalId !== null) {
				window.clearInterval(intervalId);
			}
		},
	};
}
