"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import {
  House,
  MapPin,
  Ruler,
  CalendarDays,
  CarFront,
  Bath,
  BedDouble,
  Sparkles,
  ArrowRight,
  Info,
  RotateCcw,
  CheckCircle2,
  SlidersHorizontal,
  Building2,
  Trees,
  Layers3,
  Warehouse,
  Sofa,
  ClipboardList,
} from "lucide-react";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
// ======================================================
// QUICK ESTIMATE: 12 FEATURES
// ======================================================

const neighborhoodOptions = [
  "Blmngtn",
  "Blueste",
  "BrDale",
  "BrkSide",
  "ClearCr",
  "CollgCr",
  "Crawfor",
  "Edwards",
  "Gilbert",
  "IDOTRR",
  "MeadowV",
  "Mitchel",
  "NAmes",
  "NoRidge",
  "NPkVill",
  "NridgHt",
  "NWAmes",
  "OldTown",
  "SWISU",
  "Sawyer",
  "SawyerW",
  "Somerst",
  "StoneBr",
  "Timber",
  "Veenker",
];


const quickFields = [
  {
    name: "OverallQual",
    label: "Overall Quality",
    description: "Quality of materials and finish",
    type: "number",
    placeholder: "1 - 10",
    min: 1,
    max: 10,
    icon: Sparkles,
  },
  {
    name: "OverallCond",
    label: "Overall Condition",
    description: "Overall condition of the property",
    type: "number",
    placeholder: "1 - 10",
    min: 1,
    max: 10,
    icon: House,
  },
  {
    name: "Neighborhood",
    label: "Neighborhood",
    description: "Physical location of the property",
    type: "select",
    placeholder: "Select neighborhood",
    options: neighborhoodOptions,
    icon: MapPin,
  },
  {
    name: "GrLivArea",
    label: "Living Area",
    description: "Above-ground living area (sq ft)",
    type: "number",
    placeholder: "e.g. 1710",
    min: 1,
    icon: Ruler,
  },
  {
    name: "2ndFlrSF",
    label: "Second Floor Area",
    description: "Second floor area (sq ft)",
    type: "number",
    placeholder: "e.g. 800",
    min: 0,
    icon: Layers3,
  },
  {
    name: "TotalBsmtSF",
    label: "Total Basement Area",
    description: "Total basement area (sq ft)",
    type: "number",
    placeholder: "e.g. 856",
    min: 0,
    icon: House,
  },
  {
    name: "GarageCars",
    label: "Garage Capacity",
    description: "Number of cars in garage",
    type: "number",
    placeholder: "e.g. 2",
    min: 0,
    icon: CarFront,
  },
  {
    name: "GarageArea",
    label: "Garage Area",
    description: "Garage area (sq ft)",
    type: "number",
    placeholder: "e.g. 548",
    min: 0,
    icon: Ruler,
  },
  {
    name: "YearBuilt",
    label: "Year Built",
    description: "Original construction year",
    type: "number",
    placeholder: "e.g. 2005",
    min: 1800,
    icon: CalendarDays,
  },
  {
    name: "YearRemodAdd",
    label: "Year Remodeled",
    description: "Remodel or addition year",
    type: "number",
    placeholder: "e.g. 2008",
    min: 1800,
    icon: CalendarDays,
  },
  {
    name: "FullBath",
    label: "Full Bathrooms",
    description: "Number of full bathrooms",
    type: "number",
    placeholder: "e.g. 2",
    min: 0,
    icon: Bath,
  },
  {
    name: "BedroomAbvGr",
    label: "Bedrooms",
    description: "Bedrooms above ground level",
    type: "number",
    placeholder: "e.g. 3",
    min: 0,
    icon: BedDouble,
  },
  {
    name: "LotArea",
    label: "Lot Area",
    description: "Total lot size (sq ft)",
    type: "number",
    placeholder: "e.g. 10000",
    min: 1,
    icon: Ruler,
  },
  {
    name: "Exterior1st",
    label: "Exterior Material",
    description: "Primary material covering the exterior",
    type: "select",
    placeholder: "Select exterior material",
    options: [
      "AsbShng",
      "AsphShn",
      "BrkComm",
      "BrkFace",
      "CBlock",
      "CemntBd",
      "HdBoard",
      "ImStucc",
      "MetalSd",
      "Other",
      "Plywood",
      "PreCast",
      "Stone",
      "Stucco",
      "VinylSd",
      "Wd Sdng",
      "WdShing",
    ],
    icon: Building2,
  },
  {
    name: "YrSold",
    label: "Year Sold",
    description: "Year of property sale",
    type: "number",
    placeholder: "e.g. 2010",
    min: 2000,
    icon: CalendarDays,
  },
];


// ======================================================
// ADVANCED ESTIMATE: 75 RAW FEATURES
// ======================================================

type AdvancedField = {
  name: string;
  label: string;
  type: "number" | "select";
  description?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: string;
  options?: string[];
};

type AdvancedGroup = {
  title: string;
  description: string;
  icon: typeof House;
  fields: AdvancedField[];
};

const qualityOptions = ["Ex", "Gd", "TA", "Fa", "Po"];
const qualityWithNone = ["Ex", "Gd", "TA", "Fa", "Po", "None"];

const advancedGroups: AdvancedGroup[] = [
  // 01 - PROPERTY & LOCATION
  {
    title: "Property & Location",
    description: "Basic classification and location of the property",
    icon: MapPin,
    fields: [
      {
        name: "MSSubClass",
        label: "Building Class",
        type: "number",
        placeholder: "e.g. 60",
        min: 0,
      },
      {
        name: "MSZoning",
        label: "Zoning Classification",
        type: "select",
        options: ["A", "C", "FV", "I", "RH", "RL", "RP", "RM"],
      },
      {
        name: "LotFrontage",
        label: "Lot Frontage",
        type: "number",
        placeholder: "e.g. 70",
        min: 0,
        step: "any",
        description: "Street-connected property frontage (ft)",
      },
      {
        name: "LotArea",
        label: "Lot Area",
        type: "number",
        placeholder: "e.g. 10000",
        min: 0,
        description: "Lot size in square feet",
      },
      {
        name: "Street",
        label: "Street Type",
        type: "select",
        options: ["Grvl", "Pave"],
      },
      {
        name: "LotShape",
        label: "Lot Shape",
        type: "select",
        options: ["Reg", "IR1", "IR2", "IR3"],
      },
      {
        name: "LandContour",
        label: "Land Contour",
        type: "select",
        options: ["Lvl", "Bnk", "HLS", "Low"],
      },
      {
        name: "Utilities",
        label: "Utilities",
        type: "select",
        options: ["AllPub", "NoSewr", "NoSeWa", "ELO"],
      },
      {
        name: "LotConfig",
        label: "Lot Configuration",
        type: "select",
        options: ["Inside", "Corner", "CulDSac", "FR2", "FR3"],
      },
      {
        name: "LandSlope",
        label: "Land Slope",
        type: "select",
        options: ["Gtl", "Mod", "Sev"],
      },
      {
        name: "Neighborhood",
        label: "Neighborhood",
        type: "select",
        options: neighborhoodOptions,
      },
      {
        name: "Condition1",
        label: "Proximity Condition 1",
        type: "select",
        options: [
          "Artery", "Feedr", "Norm", "RRNn", "RRAn",
          "PosN", "PosA", "RRNe", "RRAe",
        ],
      },
      {
        name: "Condition2",
        label: "Proximity Condition 2",
        type: "select",
        options: [
          "Artery", "Feedr", "Norm", "RRNn", "RRAn",
          "PosN", "PosA", "RRNe", "RRAe",
        ],
      },
      {
        name: "BldgType",
        label: "Building Type",
        type: "select",
        options: ["1Fam", "2fmCon", "Duplex", "TwnhsE", "Twnhs"],
      },
      {
        name: "HouseStyle",
        label: "House Style",
        type: "select",
        options: [
          "1Story", "1.5Fin", "1.5Unf", "2Story",
          "2.5Fin", "2.5Unf", "SFoyer", "SLvl",
        ],
      },
    ],
  },

  // 02 - BUILDING & EXTERIOR
  {
    title: "Building & Exterior",
    description: "Construction, quality, roof and exterior materials",
    icon: Building2,
    fields: [
      {
        name: "OverallQual",
        label: "Overall Quality",
        type: "number",
        min: 1,
        max: 10,
        placeholder: "1 - 10",
      },
      {
        name: "OverallCond",
        label: "Overall Condition",
        type: "number",
        min: 1,
        max: 10,
        placeholder: "1 - 10",
      },
      {
        name: "YearBuilt",
        label: "Year Built",
        type: "number",
        min: 1800,
        placeholder: "e.g. 2005",
      },
      {
        name: "YearRemodAdd",
        label: "Year Remodeled",
        type: "number",
        min: 1800,
        placeholder: "e.g. 2008",
      },
      {
        name: "RoofStyle",
        label: "Roof Style",
        type: "select",
        options: ["Flat", "Gable", "Gambrel", "Hip", "Mansard", "Shed"],
      },
      {
        name: "RoofMatl",
        label: "Roof Material",
        type: "select",
        options: [
          "ClyTile", "CompShg", "Membran", "Metal",
          "Roll", "Tar&Grv", "WdShake", "WdShngl",
        ],
      },
      {
        name: "Exterior1st",
        label: "Exterior Material 1",
        type: "select",
        options: [
          "AsbShng", "AsphShn", "BrkComm", "BrkFace", "CBlock",
          "CemntBd", "HdBoard", "ImStucc", "MetalSd", "Other",
          "Plywood", "PreCast", "Stone", "Stucco", "VinylSd",
          "Wd Sdng", "WdShing",
        ],
      },
      {
        name: "Exterior2nd",
        label: "Exterior Material 2",
        type: "select",
        options: [
          "AsbShng", "AsphShn", "BrkComm", "BrkFace", "CBlock",
          "CemntBd", "HdBoard", "ImStucc", "MetalSd", "Other",
          "Plywood", "PreCast", "Stone", "Stucco", "VinylSd",
          "Wd Sdng", "WdShing",
        ],
      },
      {
        name: "MasVnrType",
        label: "Masonry Veneer Type",
        type: "select",
        options: ["BrkCmn", "BrkFace", "CBlock", "None", "Stone"],
      },
      {
        name: "MasVnrArea",
        label: "Masonry Veneer Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 100",
        description: "Area in square feet",
      },
      {
        name: "ExterQual",
        label: "Exterior Quality",
        type: "select",
        options: qualityOptions,
      },
      {
        name: "ExterCond",
        label: "Exterior Condition",
        type: "select",
        options: qualityOptions,
      },
      {
        name: "Foundation",
        label: "Foundation Type",
        type: "select",
        options: ["BrkTil", "CBlock", "PConc", "Slab", "Stone", "Wood"],
      },
    ],
  },

  // 03 - BASEMENT
  {
    title: "Basement",
    description: "Basement quality, exposure and finished areas",
    icon: Layers3,
    fields: [
      {
        name: "BsmtQual",
        label: "Basement Height / Quality",
        type: "select",
        options: qualityWithNone,
      },
      {
        name: "BsmtCond",
        label: "Basement Condition",
        type: "select",
        options: qualityWithNone,
      },
      {
        name: "BsmtExposure",
        label: "Basement Exposure",
        type: "select",
        options: ["Gd", "Av", "Mn", "No", "None"],
      },
      {
        name: "BsmtFinType1",
        label: "Basement Finish Type 1",
        type: "select",
        options: ["GLQ", "ALQ", "BLQ", "Rec", "LwQ", "Unf", "None"],
      },
      {
        name: "BsmtFinSF1",
        label: "Finished Area 1",
        type: "number",
        min: 0,
        placeholder: "e.g. 500",
      },
      {
        name: "BsmtFinType2",
        label: "Basement Finish Type 2",
        type: "select",
        options: ["GLQ", "ALQ", "BLQ", "Rec", "LwQ", "Unf", "None"],
      },
      {
        name: "BsmtFinSF2",
        label: "Finished Area 2",
        type: "number",
        min: 0,
        placeholder: "e.g. 200",
      },
      {
        name: "BsmtUnfSF",
        label: "Unfinished Basement Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 300",
      },
      {
        name: "TotalBsmtSF",
        label: "Total Basement Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 1000",
      },
    ],
  },

  // 04 - HEATING & LIVING AREA
  {
    title: "Heating & Living Area",
    description: "Heating systems and above-ground living spaces",
    icon: House,
    fields: [
      {
        name: "Heating",
        label: "Heating Type",
        type: "select",
        options: ["Floor", "GasA", "GasW", "Grav", "OthW", "Wall"],
      },
      {
        name: "HeatingQC",
        label: "Heating Quality",
        type: "select",
        options: qualityOptions,
      },
      {
        name: "CentralAir",
        label: "Central Air Conditioning",
        type: "select",
        options: ["Y", "N"],
      },
      {
        name: "Electrical",
        label: "Electrical System",
        type: "select",
        options: ["SBrkr", "FuseA", "FuseF", "FuseP", "Mix"],
      },
      {
        name: "1stFlrSF",
        label: "First Floor Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 1000",
      },
      {
        name: "2ndFlrSF",
        label: "Second Floor Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 800",
      },
      {
        name: "LowQualFinSF",
        label: "Low Quality Finished Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
      {
        name: "GrLivArea",
        label: "Above Ground Living Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 1700",
      },
      {
        name: "BsmtFullBath",
        label: "Basement Full Bathrooms",
        type: "number",
        min: 0,
        placeholder: "e.g. 1",
      },
      {
        name: "BsmtHalfBath",
        label: "Basement Half Bathrooms",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
    ],
  },

  // 05 - INTERIOR & ROOMS
  {
    title: "Interior & Rooms",
    description: "Room count, kitchen, bathrooms and fireplace details",
    icon: Sofa,
    fields: [
      {
        name: "FullBath",
        label: "Full Bathrooms",
        type: "number",
        min: 0,
        placeholder: "e.g. 2",
      },
      {
        name: "HalfBath",
        label: "Half Bathrooms",
        type: "number",
        min: 0,
        placeholder: "e.g. 1",
      },
      {
        name: "BedroomAbvGr",
        label: "Bedrooms Above Ground",
        type: "number",
        min: 0,
        placeholder: "e.g. 3",
      },
      {
        name: "KitchenAbvGr",
        label: "Kitchens",
        type: "number",
        min: 0,
        placeholder: "e.g. 1",
      },
      {
        name: "KitchenQual",
        label: "Kitchen Quality",
        type: "select",
        options: qualityOptions,
      },
      {
        name: "TotRmsAbvGrd",
        label: "Total Rooms Above Ground",
        type: "number",
        min: 0,
        placeholder: "e.g. 7",
      },
      {
        name: "Functional",
        label: "Home Functionality",
        type: "select",
        options: ["Typ", "Min1", "Min2", "Mod", "Maj1", "Maj2", "Sev", "Sal"],
      },
      {
        name: "Fireplaces",
        label: "Number of Fireplaces",
        type: "number",
        min: 0,
        placeholder: "e.g. 1",
      },
      {
        name: "FireplaceQu",
        label: "Fireplace Quality",
        type: "select",
        options: qualityWithNone,
      },
    ],
  },

  // 06 - GARAGE
  {
    title: "Garage & Parking",
    description: "Garage type, capacity, quality and condition",
    icon: Warehouse,
    fields: [
      {
        name: "GarageType",
        label: "Garage Type",
        type: "select",
        options: ["2Types", "Attchd", "Basment", "BuiltIn", "CarPort", "Detchd", "None"],
      },
      {
        name: "GarageYrBlt",
        label: "Garage Year Built",
        type: "number",
        min: 1800,
        placeholder: "e.g. 2005",
      },
      {
        name: "GarageFinish",
        label: "Garage Finish",
        type: "select",
        options: ["Fin", "RFn", "Unf", "None"],
      },
      {
        name: "GarageCars",
        label: "Garage Capacity",
        type: "number",
        min: 0,
        placeholder: "e.g. 2",
      },
      {
        name: "GarageArea",
        label: "Garage Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 500",
        description: "Garage area in square feet",
      },
      {
        name: "GarageQual",
        label: "Garage Quality",
        type: "select",
        options: qualityWithNone,
      },
      {
        name: "GarageCond",
        label: "Garage Condition",
        type: "select",
        options: qualityWithNone,
      },
      {
        name: "PavedDrive",
        label: "Paved Driveway",
        type: "select",
        options: ["Y", "P", "N"],
      },
    ],
  },

  // 07 - OUTDOOR FEATURES
  {
    title: "Outdoor Features",
    description: "Decks, porches, pool and additional property features",
    icon: Trees,
    fields: [
      {
        name: "WoodDeckSF",
        label: "Wood Deck Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 150",
      },
      {
        name: "OpenPorchSF",
        label: "Open Porch Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 50",
      },
      {
        name: "EnclosedPorch",
        label: "Enclosed Porch Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
      {
        name: "3SsnPorch",
        label: "Three-Season Porch Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
      {
        name: "ScreenPorch",
        label: "Screen Porch Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
      {
        name: "PoolArea",
        label: "Pool Area",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
      {
        name: "MiscVal",
        label: "Miscellaneous Feature Value",
        type: "number",
        min: 0,
        placeholder: "e.g. 0",
      },
    ],
  },

  // 08 - SALE INFORMATION
  {
    title: "Sale Information",
    description: "Transaction timing and sale conditions",
    icon: ClipboardList,
    fields: [
      {
        name: "MoSold",
        label: "Month Sold",
        type: "number",
        min: 1,
        max: 12,
        placeholder: "1 - 12",
      },
      {
        name: "YrSold",
        label: "Year Sold",
        type: "number",
        min: 2000,
        placeholder: "e.g. 2010",
      },
      {
        name: "SaleType",
        label: "Sale Type",
        type: "select",
        options: [
          "WD", "CWD", "VWD", "New", "COD", "Con",
          "ConLw", "ConLI", "ConLD", "Oth",
        ],
      },
      {
        name: "SaleCondition",
        label: "Sale Condition",
        type: "select",
        options: ["Normal", "Abnorml", "AdjLand", "Alloca", "Family", "Partial"],
      },
    ],
  },
];

// ======================================================
// FORM STATE & PAYLOAD HELPERS
// ======================================================

type Mode = "quick" | "advanced";

type PredictionPayload = Record<string, string | number | null>;

type PredictionResult = {
  success: boolean;
  predicted_price_usd: number;
  currency: string;
  model: string;
};
function PredictionResultCard({
  prediction,
  formattedPrice,
}: {
  prediction: PredictionResult;
  formattedPrice: string;
}) {
  return (
    <div className="predict-notice">
      <CheckCircle2 size={20} />

      <div>
        <p>
          <strong>Estimated Property Price</strong>
        </p>

        <h2>{formattedPrice}</h2>

        <p>Currency: USD</p>
        <p>Model: {prediction.model}</p>
      </div>
    </div>
  );
}
const emptyQuickValues = () =>
  Object.fromEntries(quickFields.map((field) => [field.name, ""]));

const emptyAdvancedValues = () =>
  Object.fromEntries(
    advancedGroups.flatMap((group) =>
      group.fields.map((field) => [field.name, ""])
    )
  );

function buildAdvancedPayload(
  values: Record<string, string>
): PredictionPayload {
  const payload: PredictionPayload = {};

  advancedGroups.forEach((group) => {
    group.fields.forEach((field) => {
      const rawValue = (values[field.name] ?? "").trim();

      if (field.type === "number") {
        if (rawValue === "") {
          payload[field.name] = null;
        } else {
          const numericValue = Number(rawValue);
          payload[field.name] = Number.isFinite(numericValue)
            ? numericValue
            : null;
        }
      } else {
        payload[field.name] = rawValue === "" ? "None" : rawValue;
      }
    });
  });

  return payload;
}


export default function PredictPage() {
  const [quickValues, setQuickValues] = useState<Record<string, string>>(
    emptyQuickValues
  );
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [advancedValues, setAdvancedValues] = useState<Record<string, string>>(
    emptyAdvancedValues
  );
  const [submitted, setSubmitted] = useState(false);
  const [advancedPayload, setAdvancedPayload] =
    useState<PredictionPayload | null>(null);
  const [activeMode, setActiveMode] = useState<Mode>("quick");

  function handleQuickChange(name: string, value: string) {
    setQuickValues((previous) => ({
      ...previous,
      [name]: value,
    }));
    setSubmitted(false);
    setPrediction(null);
    setError("");
  }

  function handleAdvancedChange(name: string, value: string) {
    setAdvancedValues((previous) => ({
      ...previous,
      [name]: value,
    }));
    setSubmitted(false);
    setAdvancedPayload(null);
    setPrediction(null);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setPrediction(null);
    setSubmitted(false);

    try {
      let payload: PredictionPayload;

      // QUICK ESTIMATE
      if (activeMode === "quick") {
        const yearBuilt = Number(quickValues.YearBuilt);
        const yearRemodAdd = Number(quickValues.YearRemodAdd);
        const yearSold = Number(quickValues.YrSold);

        if (yearRemodAdd < yearBuilt) {
          throw new Error(
            "Year Remodeled cannot be earlier than Year Built."
          );
        }

        if (yearSold < yearBuilt) {
          throw new Error(
            "Year Sold cannot be earlier than Year Built."
          );
        }



        if (yearBuilt > 2010 || yearSold > 2010) {
          throw new Error(
            "Please enter a year within the Ames Housing dataset range (up to 2010)."
          );
        }

        payload = {};

        quickFields.forEach((field) => {
          const rawValue = quickValues[field.name]?.trim() ?? "";

          if (rawValue === "") {
            payload[field.name] = null;
          } else if (field.type === "select") {
            payload[field.name] = rawValue;
          } else {
            payload[field.name] = Number(rawValue);
          }
        });
      } else {
        // ADVANCED ESTIMATE
        payload = buildAdvancedPayload(advancedValues);
        setAdvancedPayload(payload);

        console.log("Advanced Prediction Payload:", payload);
        console.log(
          "Number of raw features:",
          Object.keys(payload).length
        );
      }

      // SEND REQUEST TO FASTAPI
      const requestBody = { ...payload, _mode: activeMode };
      const response = await fetch(
        `${API_URL}/predict`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Unable to predict property price. Please try again."
        );
      }

      if (
        !data.success ||
        !Number.isFinite(data.predicted_price_usd)
      ) {
        throw new Error(
          "The prediction service returned an invalid result."
        );
      }

      setPrediction(data);
      setSubmitted(true);

      console.log("Prediction Result:", data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";

      setError(message);
      console.error("Prediction Error:", err);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    if (activeMode === "quick") {
      setQuickValues(emptyQuickValues());
    } else {
      setAdvancedValues(emptyAdvancedValues());
    }

    setPrediction(null);
    setError("");
    setLoading(false);
    setSubmitted(false);
    setAdvancedPayload(null);
  }

  function changeMode(mode: Mode) {
    setActiveMode(mode);
    setPrediction(null);
    setError("");
    setLoading(false);
    setSubmitted(false);
    setAdvancedPayload(null);
  }

  const advancedFeatureCount = advancedGroups.reduce(
    (total, group) => total + group.fields.length,
    0
  );

  const formattedPrice = prediction
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(prediction.predicted_price_usd)
    : "";

  return (
    <div className="predict-container predict-page">
      {/* PAGE INTRO */}
      <div className="predict-intro">
        <div className="eyebrow">SMART PROPERTY VALUATION</div>

        <h1 className="subpage-title">Predict Property Price</h1>

        <p className="subpage-description">
          Discover your property's estimated market value.
          Choose your preferred valuation method and enter
          the property details to get started.
        </p>
      </div>

      {/* MODE SWITCH */}
      <div className="predict-mode-switch">
        <button
          type="button"
          className={`predict-mode-tab ${
            activeMode === "quick" ? "active" : ""
          }`}
          onClick={() => changeMode("quick")}
          aria-pressed={activeMode === "quick"}
        >
          <div className="mode-tab-icon">
            <Sparkles size={20} />
          </div>

          <span>
            <strong>Quick Estimate</strong>
            <small>15 essential property features</small>
          </span>

          {activeMode === "quick" && (
            <CheckCircle2 className="mode-check" size={18} />
          )}
        </button>

        <button
          type="button"
          className={`predict-mode-tab ${
            activeMode === "advanced" ? "active" : ""
          }`}
          onClick={() => changeMode("advanced")}
          aria-pressed={activeMode === "advanced"}
        >
          <div className="mode-tab-icon">
            <SlidersHorizontal size={20} />
          </div>

          <span>
            <strong>Advanced Estimate</strong>
            <small>75 detailed property features</small>
          </span>

          {activeMode === "advanced" && (
            <CheckCircle2 className="mode-check" size={18} />
          )}
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="predict-content">
        {/* LEFT: FORM */}
        <section className="predict-form-card">
          {activeMode === "quick" ? (
            <>
              <div className="predict-card-header">
                <div className="predict-header-icon">
                  <House size={23} />
                </div>

                <div>
                  <h2>Property Information</h2>
                  <p>Provide the essential details of your property</p>
                </div>

                <span className="required-label">* Required fields</span>
              </div>

              <div className="predict-section-title">
                <span>01</span>
                General Information
              </div>

              <form onSubmit={handleSubmit}>
                <div className="predict-fields-grid">
                  {quickFields.map((field) => {
                    const Icon = field.icon;

                    return (
                      <div className="predict-field" key={field.name}>
                        <label htmlFor={`quick-${field.name}`}>
                          {field.label}
                          <span className="required-star">*</span>
                        </label>

                        <div className="predict-input-wrap">
                          <Icon size={17} />

                            {field.type === "select" ? (
                            <select
                              id={`quick-${field.name}`}
                              value={quickValues[field.name] ?? ""}
                              onChange={(event) =>
                                handleQuickChange(
                                  field.name,
                                  event.target.value
                                )
                              }
                              required
                            >
                              <option value="">
                                {field.placeholder ?? "Select an option"}
                              </option>

                              {field.options?.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                                                    ) : (
                            <input
                              id={`quick-${field.name}`}
                              type="number"
                              placeholder={field.placeholder}
                              value={quickValues[field.name] ?? ""}
                              min={field.min}
                              max={field.max}
                              step="1"
                              onChange={(event) =>
                                handleQuickChange(
                                  field.name,
                                  event.target.value
                                )
                              }
                              required
                            />
                          )}
                        </div>

                        <small>{field.description}</small>
                      </div>
                    );
                  })}
                </div>

                <div className="predict-notice">
                  <Info size={18} />
                  <p>
                    All area measurements should be entered in square feet.
                    Please provide accurate property information.
                  </p>
                </div>

                {error && (
                  <div className="predict-notice">
                    <Info size={18} />
                    <p>{error}</p>
                  </div>
                )}

                {prediction && (
                  <div className="predict-notice">
                    <CheckCircle2 size={20} />
                    <div>
                      <p>
                        <strong>Estimated Property Price</strong>
                      </p>
                      <h2>{formattedPrice}</h2>
                      <p>
                        Model: {prediction.model}
                      </p>
                    </div>
                  </div>
                )}

                <div className="predict-actions">
                  <button
                    type="button"
                    className="reset-button"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    <RotateCcw size={16} />
                    Reset Form
                  </button>

                  <button
                    type="submit"
                    className="predict-submit"
                    disabled={loading}
                  >
                    {loading ? "Calculating..." : "Get Price Estimate"}
                    {loading ? null : <ArrowRight size={17} />}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <div className="predict-card-header">
                <div className="predict-header-icon">
                  <SlidersHorizontal size={23} />
                </div>

                <div>
                  <h2>Advanced Property Information</h2>
                  <p>
                    Provide detailed information about your property
                  </p>
                </div>

                <span className="required-label">
                  {advancedFeatureCount} Features
                </span>
              </div>

              <div className="advanced-intro">
                <div>
                  <span className="advanced-label">
                    ADVANCED VALUATION
                  </span>
                  <h3>Explore Every Property Detail</h3>
                  <p>
                    Complete the sections below to describe your property
                    in greater detail. Fields that do not apply can be
                    left blank when numerical, or set to None when available
                    in a dropdown.
                  </p>
                </div>

                <div className="advanced-count">
                  <strong>{advancedFeatureCount}</strong>
                  <span>Raw features</span>
                </div>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="advanced-groups">
                  {advancedGroups.map((group, index) => {
                    const GroupIcon = group.icon;

                    return (
                      <section
                        className="advanced-group"
                        key={group.title}
                      >
                        <div className="advanced-group-header">
                          <div className="advanced-group-icon">
                            <GroupIcon size={19} />
                          </div>

                          <div>
                            <span className="advanced-group-number">
                              SECTION {String(index + 1).padStart(2, "0")}
                            </span>
                            <h3>{group.title}</h3>
                            <p>{group.description}</p>
                          </div>

                          <span className="advanced-group-count">
                            {group.fields.length} fields
                          </span>
                        </div>

                        <div className="predict-fields-grid advanced-fields-grid">
                          {group.fields.map((field) => (
                            <div
                              className="predict-field"
                              key={field.name}
                            >
                              <label htmlFor={`advanced-${field.name}`}>
                                {field.label}
                              </label>

                              <div className="advanced-input-wrap">
                                {field.type === "select" ? (
                                  <select
                                    id={`advanced-${field.name}`}
                                    value={advancedValues[field.name] ?? ""}
                                    onChange={(event) =>
                                      handleAdvancedChange(
                                        field.name,
                                        event.target.value
                                      )
                                    }
                                  >
                                    <option value="">
                                      Select an option
                                    </option>

                                    {field.options?.map((option) => (
                                      <option
                                        value={option}
                                        key={option}
                                      >
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    id={`advanced-${field.name}`}
                                    type="number"
                                    placeholder={
                                      field.placeholder ?? "Enter value"
                                    }
                                    value={advancedValues[field.name] ?? ""}
                                    onChange={(event) =>
                                      handleAdvancedChange(
                                        field.name,
                                        event.target.value
                                      )
                                    }
                                    min={field.min}
                                    max={field.max}
                                    step={field.step ?? "1"}
                                  />
                                )}
                              </div>

                              {field.description && (
                                <small>{field.description}</small>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>

                <div className="predict-notice">
                  <Info size={18} />
                  <p>
                    Age, TotalSF and TotalBath are calculated automatically
                    from the original property information. You do not need
                    to enter these derived features.
                  </p>
                </div>
                {loading && (
                  <div className="predict-notice">
                    <Sparkles size={20} />
                    <p>
                      Analyzing property details and estimating market value...
                      </p>
                      </div>
                )}

                {error && (
                  <div className="predict-notice">
                    <Info size={18} />
                    <p>{error}</p>
                  </div>
                )}

                {prediction && (
                  <div className="predict-notice">
                    <CheckCircle2 size={20} />
                    <div>
                      <p>
                        <strong>Estimated Property Price</strong>
                      </p>
                      <h2>{formattedPrice}</h2>
                      <p>
                        Model: {prediction.model}
                      </p>
                    </div>
                  </div>
                )}

                <div className="predict-actions">
                  <button
                    type="button"
                    className="reset-button"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    <RotateCcw size={16} />
                    Reset Form
                  </button>

                  <button
                    type="submit"
                    className="predict-submit"
                    disabled={loading}
                  >
                    {loading ? "Calculating..." : "Get Price Estimate"}
                    {loading ? null : <ArrowRight size={17} />}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* RIGHT: SIDEBAR */}
        <aside className="predict-sidebar">
          <div className="predict-photo">
            <div className="predict-photo-overlay">
              <span>AMES PROPERTY INTELLIGENCE</span>
              <h3>
                Every home has a story. Let's discover its value.
              </h3>
            </div>
          </div>

          <div className="predict-info-card">
            <Sparkles size={21} />
            <h3>Intelligent Valuation</h3>
            <p>
              Our Quantile Regression model analyzes property
              characteristics to estimate residential sale prices.
            </p>
          </div>

          <div className="advanced-card">
            <div className="advanced-card-top">
              <span>YOUR VALUATION</span>
              <span className="coming-soon-label">Two modes</span>
            </div>

            <h3>Choose Your Level of Detail</h3>

            <p>
              Start with 15 essential features or explore all 75
              original property features in Advanced mode.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
