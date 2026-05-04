
```javascript
import Anthropic from "@anthropic-ai/sdk";
import * as readline from "readline";

const client = new Anthropic();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer);
    });
  });
}

// Define the tools for unit and currency conversion
const tools = [
  {
    name: "convert_units",
    description:
      "Converts between different units of measurement (length, weight, volume, temperature, etc.)",
    input_schema: {
      type: "object",
      properties: {
        value: {
          type: "number",
          description: "The value to convert",
        },
        from_unit: {
          type: "string",
          description:
            "The unit to convert from (e.g., 'meters', 'feet', 'kilograms', 'pounds', 'celsius', 'fahrenheit')",
        },
        to_unit: {
          type: "string",
          description: "The unit to convert to",
        },
      },
      required: ["value", "from_unit", "to_unit"],
    },
  },
  {
    name: "convert_currency",
    description:
      "Converts between different currencies using current exchange rates",
    input_schema: {
      type: "object",
      properties: {
        amount: {
          type: "number",
          description: "The amount of money to convert",
        },
        from_currency: {
          type: "string",
          description: "The currency code to convert from (e.g., 'USD', 'EUR', 'GBP')",
        },
        to_currency: {
          type: "string",
          description: "The currency code to convert to",
        },
      },
      required: ["amount", "from_currency", "to_currency"],
    },
  },
  {
    name: "list_available_units",
    description:
      "Lists all available unit types and their conversions that the system supports",
    input_schema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
];

// Unit conversion data
const unitConversions = {
  length: {
    meter: 1,
    kilometer: 0.001,
    centimeter: 100,
    millimeter: 1000,
    mile: 0.000621371,
    yard: 1.09361,
    foot: 3.28084,
    inch: 39.3701,
  },
  weight: {
    kilogram: 1,
    gram: 1000,
    milligram: 1000000,
    pound: 2.20462,
    ounce: 35.274,
    ton: 0.001,
  },
  volume: {
    liter: 1,
    milliliter: 1000,
    gallon: 0.264172,
    quart: 1.05669,
    pint: 2.11338,
    cup: 4.22675,
    "fluid-ounce": 33.814,
  },
  temperature: {
    celsius: "special",
    fahrenheit: "special",
    kelvin: "special",
  },
};

// Mock exchange rates (in production, you'd fetch these from an API)
const exchangeRates = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 149.5,
  AUD: 1.52,
  CAD: 1.36,
  CHF: 0.88,
  CNY: 7.24,
  INR: 83.12,
  MXN: 17.05,
};

function convertUnits(value, fromUnit, toUnit) {
  const fromUnitLower = fromUnit.toLowerCase();
  const toUnitLower = toUnit.toLowerCase();

  // Handle temperature conversions
  if (
    ["celsius", "fahrenheit", "kelvin"].includes(fromUnitLower) &&
    ["celsius", "fahrenheit", "kelvin"].includes(toUnitLower)
  ) {
    let celsius = value;

    // Convert to Celsius first
    if (fromUnitLower === "fahrenheit") {
      celsius = ((value - 32) * 5) / 9;
    } else if (fromUnitLower === "kelvin") {
      celsius = value - 273.15;
    }

    // Convert from Celsius to target unit
    if (toUnitLower === "fahrenheit") {
      return (celsius * 9) / 5 + 32;
    } else if (toUnitLower === "kelvin") {
      return celsius + 273.15;
    }
    return celsius;
  }

  // Find the category
  for (const [category, units] of Object.entries(unitConversions)) {
    if (fromUnitLower in units && toUnitLower in units) {
      const fromRate = units[fromUnitLower];
      const toRate = units[toUnitLower];
      return (value * toRate) / fromRate;
    }
  }

  throw new Error(
    `Cannot convert from ${fromUnit} to ${toUnit}. Invalid units or incompatible categories.`
  );
}

function convertCurrency(amount, fromCurrency, toCurrency) {
  const fromCode = fromCurrency.toUpperCase();
  const toCode = toCurrency.toUpperCase();

  if (!(fromCode in exchangeRates)) {
    throw new Error(`Unknown currency: ${fromCode}`);
  }
  if (!(toCode in exchangeRates)) {
    throw new Error(`Unknown currency: ${toCode}`);
  }

  const fromRate = exchangeRates[fromCode];
  const toRate = exchangeRates[toCode];

  return (