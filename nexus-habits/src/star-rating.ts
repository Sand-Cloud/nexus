export interface StarRatingResult {
	container: HTMLElement;
	getValue: () => number;
	setValue: (n: number) => void;
}

export function createStarRating(
	parent: HTMLElement,
	defaultValue: number,
	onChange: (value: number) => void,
): StarRatingResult {
	const container = parent.createDiv({ cls: "nexus-star-rating" });
	let current = defaultValue;
	const stars: HTMLElement[] = [];

	function render() {
		for (let i = 0; i < stars.length; i++) {
			const star = stars[i]!;
			if (i < current) {
				star.addClass("nexus-star-filled");
				star.setText("\u2605"); // filled star
			} else {
				star.removeClass("nexus-star-filled");
				star.setText("\u2606"); // empty star
			}
		}
	}

	for (let i = 0; i < 5; i++) {
		const star = container.createEl("button", {
			cls: "nexus-star",
			attr: {
				"aria-label": `${i + 1} star${i === 0 ? "" : "s"}`,
				type: "button",
			},
		});
		star.addEventListener("click", () => {
			current = i + 1;
			render();
			onChange(current);
		});
		stars.push(star);
	}

	render();

	return {
		container,
		getValue: () => current,
		setValue: (n: number) => {
			current = Math.max(1, Math.min(5, n));
			render();
		},
	};
}
