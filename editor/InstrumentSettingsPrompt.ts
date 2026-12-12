
//import { Config, effectsIncludeEffect, EffectType } from "../synth/SynthConfig";
import { SongDocument } from "./SongDocument";
import { Prompt } from "./Prompt";
import { HTML } from "imperative-html/dist/esm/elements-strict";

const { div, button, h2 } = HTML;

export class InstrumentSettingsPrompt implements Prompt {
    private readonly _okayButton: HTMLButtonElement = button({ class: "okayButton", style: "width: 45%;" }, "Okay");

    private readonly _cancelButton: HTMLButtonElement = button({ class: "cancelButton" });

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
        this._doc.notifier.changed();
        this._close();
    };

    private _close = (): void => {
        this._doc.prompt = null;
        this._doc.undo();
    };

    public cleanUp = (): void => {};
}
