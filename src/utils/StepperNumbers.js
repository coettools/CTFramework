const DecimalParts = (value) => {
  const [mantissa, exponent = "0"] = String(value).split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;

  return { integer: BigInt(mantissa.replace(".", "")), places: fraction - Number(exponent) };
};

const ScaleNumbers = (values) => {
  const parts = values.map(DecimalParts);
  const places = Math.max(0, ...parts.map((part) => part.places));

  return { integers: parts.map((part) => part.integer * 10n ** BigInt(places - part.places)), places };
};

export const SnapStepperValue = (value, { Min, Max, Step }) => {
  const bounded = Math.min(Max, Math.max(Min, value));
  const {
    integers: [number, min, step],
    places,
  } = ScaleNumbers([bounded, Min, Step]);
  const distance = number - min;
  const count = distance / step + ((distance % step) * 2n >= step ? 1n : 0n);
  const snapped = Number(`${min + count * step}e-${places}`);

  // Both endpoints are reachable even when Max is not on the Min-relative grid.
  if (bounded === Min || bounded === Max) return bounded;

  return Math.min(Max, Math.max(Min, snapped));
};

export const AddStepperValue = (value, amount, options) => {
  const {
    integers: [number, delta],
    places,
  } = ScaleNumbers([value, amount]);

  return SnapStepperValue(Number(`${number + delta}e-${places}`), options);
};

export const ReadStepperNumbers = ({ Min = 0, Max = 100, Step = 1, LargeStep = Step * 10, Value = Min } = {}) => {
  for (const [name, value] of Object.entries({ Min, Max, Step, LargeStep, Value })) {
    if (!Number.isFinite(value)) throw new TypeError(`Stepper ${name} must be a finite number.`);
  }

  if (Max < Min) throw new RangeError("Stepper Max must be greater than or equal to Min.");
  if (Step <= 0 || LargeStep <= 0) throw new RangeError("Stepper Step and LargeStep must be positive.");

  const options = { Min, Max, Step, LargeStep };

  return { ...options, Value: SnapStepperValue(Value, options) };
};

export const ParseStepperDraft = (draft) => {
  const text = draft.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return null;
  const value = Number(text);

  return Number.isFinite(value) ? value : null;
};
