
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

export class InstrumentSettingsPrompt implements Prompt {
    private readonly _okayButton: HTMLButtonElement = button({ class: "okayButton", style: "width: 45%;" }, "Okay");

    private readonly _cancelButton: HTMLButtonElement = button({ class: "cancelButton" });

    private readonly _effects: EffectOption[] = [];

    public readonly container: HTMLDivElement = div({ class: "prompt noSelection recordingSetupPrompt", style: "width: 600px; max-height: 90%; display: flex; flex-direction: column; overflow: visible;"},
        h2("Edit Instrument"),
		this._cancelButton,
        this._okayButton,
    );

    constructor(private _doc: SongDocument) {
        this._okayButton.addEventListener("click", this._confirm); // They both do the same thing but two buttons looks better than one. -41popzic
        this._cancelButton.addEventListener("click", this._confirm);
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
