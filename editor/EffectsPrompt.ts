
import { Config, effectsIncludeEffect, EffectType } from "../synth/SynthConfig";
import { SongDocument } from "./SongDocument";
import { Prompt } from "./Prompt";
import { HTML } from "imperative-html/dist/esm/elements-strict";
import { ChangeToggleEffects } from "./changes";

const { div, button, input, label, h2 } = HTML;

interface EffectOption {
    name: string;
    flag: EffectType;
    enabled: boolean;
    checkbox: HTMLInputElement;
}

export class EffectsPrompt implements Prompt {
    private readonly _okayButton: HTMLButtonElement = button({ class: "okayButton", style: "width: 45%;" }, "Okay");

    private readonly _cancelButton: HTMLButtonElement = button({ class: "cancelButton" });

    private readonly _effects: EffectOption[] = [];

    public readonly container: HTMLDivElement = div({ class: "prompt noSelection recordingSetupPrompt", style: "width: 600px; max-height: 90%; display: flex; flex-direction: column; overflow: visible;"},
        h2("Effects"),
		this._cancelButton,
		div({ class: "effectsList" }),
        this._okayButton,
    );

    private readonly _effectsList: HTMLDivElement = this.container.querySelector(".effectsList") as HTMLDivElement;

    constructor(private _doc: SongDocument) {
		this._createEffects();

        this._okayButton.addEventListener("click", this._confirm); // They both do the same thing but two buttons looks better than one. -41popzic
        this._cancelButton.addEventListener("click", this._confirm);
    }

    private _createEffect(name: string, flag: number, enabled: boolean): void {
        const checkbox = input({ type: "checkbox", style: "width: 2em; margin-left: 1em; margin-right: 0.5em",
        });

        checkbox.checked = enabled;

        const effect: EffectOption = {name, flag, enabled, checkbox};

        this._effects.push(effect);

        this._effectsList.appendChild(label({class: "effect-row", style: "display: flex; flex-direction: row; align-items: center; margin: 0.5em 0; height: 2em;"},
			checkbox,
			name
			)
        );
    }

	private _createEffects(): void {
		const instrument = this._doc.song.channels[this._doc.channel].instruments[this._doc.getCurrentInstrument()];;
		for (const effectType of Config.effectOrder) {
			const name = Config.effectNames[effectType];

			if (name === undefined) {
				console.warn(`Missing name for effect type: ${effectType}`);
				continue;
			}

			this._createEffect(
				name,
				effectType,
				effectsIncludeEffect(instrument.effects, effectType),
			);
		}
	}

    private _confirm = (): void => {
        for (const effect of this._effects) {
            const newValue = effect.checkbox.checked;

            if (newValue !== effect.enabled) {
                this._doc.record(
                    new ChangeToggleEffects(this._doc, effect.flag, null)
                );
            }
        }

        this._doc.notifier.changed();
        this._close();
    };

    private _close = (): void => {
        this._doc.prompt = null;
		this._doc.undo();
    };

    public cleanUp = (): void => {};
}
