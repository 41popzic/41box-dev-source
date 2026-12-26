
import { Config, effectsIncludeEffect, EffectType } from "../synth/SynthConfig";
import { EffectInstance, EffectInstanceSettings } from "../synth/synth";
import { SongDocument } from "./SongDocument";
import { Prompt } from "./Prompt";
import { HTML } from "imperative-html/dist/esm/elements-strict";
import { ChangeEffectChain } from "./changes";

const { div, button, span, h2, input } = HTML;

interface EffectOption {
    name: string;
    type: EffectType;
    countInput: HTMLInputElement;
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

    constructor(private _doc: SongDocument, private _onEffectsChanged: () => void = () => {}) {
        this._createEffects();

        this._okayButton.addEventListener("click", this._confirm); // They both do the same thing but two buttons looks better than one. -41popzic
        this._cancelButton.addEventListener("click", this._confirm);
    }

    private _createEffect(name: string, type: EffectType): void {
        const instrument = this._doc.song.channels[this._doc.channel].instruments[this._doc.getCurrentInstrument()];
        const enabled = effectsIncludeEffect(instrument.effects, type);
        const currentCount = enabled ? Math.max(1, instrument.effectChain.filter(instance => instance.type === type).length) : 0;

        const countInput = input({
            type: "number",
            class: "arrowsOnHover",
            style: "width: 4.5em; text-align: center;",
            min: "0",
            step: "1",
            value: String(currentCount),
        });

        countInput.addEventListener("keydown", (event: KeyboardEvent) => {
            event.stopPropagation();
        });

        this._effects.push({ name, type, countInput });

        this._effectsList.appendChild(
            div({ class: "effect-row", style: "display: flex; flex-direction: row; align-items: center; justify-content: space-between; margin: 0.5em 0; min-height: 2.5em;"},
                span({ style: "flex: 1;" }, name),
                countInput,
            )
        );
    }

    private _createEffects(): void {
        for (const effectType of Config.effectOrder) {
            const name = Config.effectNames[effectType];

            if (name === undefined) {
                console.warn(`Missing name for effect type: ${effectType}`);
                continue;
            }

            this._createEffect(name, effectType);
        }
    }

    private _cloneEffectSettings(
        settings: EffectInstanceSettings
    ): EffectInstanceSettings {
        return {
            ...settings,

            noteFilter: settings.noteFilter
                ? {
                    controlPoints: settings.noteFilter.controlPoints.map(
                        point => ({ ...point })
                    ),
                }
                : undefined,

            noteSubFilters: settings.noteSubFilters?.map(filter =>
                filter
                    ? {
                        controlPoints: filter.controlPoints.map(
                            point => ({ ...point })
                        ),
                    }
                    : null
            ),
        };
    }

    private _confirm = (): void => {
        const instrument = this._doc.song.channels[this._doc.channel].instruments[this._doc.getCurrentInstrument()];

        const oldChain = [...instrument.effectChain];
        const oldEffects = instrument.effects;

        let newChain = [...oldChain];
        let newEffects = oldEffects;

        // Validate all inputs before making any changes.
        const desiredCounts = new Map<EffectType, number>();

        for (const effect of this._effects) {
            const text = effect.countInput.value.trim();
            const count = Number(text);

            if (
                text === "" ||
                !Number.isSafeInteger(count) ||
                count < 0
            ) {
                effect.countInput.setCustomValidity(
                    "Enter a non-negative whole number."
                );
                effect.countInput.reportValidity();
                effect.countInput.setCustomValidity("");
                return;
            }

            desiredCounts.set(effect.type, count);
        }

        for (const effect of this._effects) {
            const type = effect.type;
            const desiredCount = desiredCounts.get(type)!;

            let instances = newChain.filter(
                instance => instance.type === type
            );

            if (desiredCount === 0) {
                if (instances.length > 1) {
                    const keepInstance = instances[0];

                    newChain = newChain.filter(instance => instance.type !== type || instance === keepInstance);
                }

                newEffects &= ~(1 << type);
                continue;
            }

            if (instances.length > desiredCount) {
                const keepInstances = new Set(
                    instances.slice(0, desiredCount)
                );

                newChain = newChain.filter(
                    instance =>
                        instance.type !== type ||
                        keepInstances.has(instance)
                );

                instances = newChain.filter(
                    instance => instance.type === type
                );
            }

            while (instances.length < desiredCount) {
                const previous = instances[instances.length - 1];

                const settings = previous
                    ? this._cloneEffectSettings(previous.settings)
                    : this._cloneEffectSettings(
                        instrument.createEffectInstance(type).settings
                    );

                // New instances start unmuted.
                settings.muted = false;

                const newInstance: EffectInstance = {
                    type,
                    settings,
                };

                newChain.push(newInstance);
                instances.push(newInstance);
            }

            newEffects |= 1 << type;
        }

        const chainChanged = newChain.length !== oldChain.length || newChain.some((instance, index) => instance !== oldChain[index]);

        if (chainChanged || newEffects !== oldEffects) {
            const change = new ChangeEffectChain(
                this._doc,
                oldChain,
                newChain,
                oldEffects,
                newEffects
            );

            this._doc.record(change);
        }

        this._close();
        this._doc.notifier.changed();
        this._onEffectsChanged();
    };

    private _close = (): void => {
        this._doc.prompt = null;
		this._doc.undo();
    };

    public cleanUp = (): void => {};
}

