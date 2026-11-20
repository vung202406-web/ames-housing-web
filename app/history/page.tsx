
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  History,
  Clock3,
  Search,
  TrendingUp,
  DollarSign,
  House,
  CalendarDays,
  ArrowUpRight,
  X,
  Ruler,
  BedDouble,
  Bath,
  MapPin,
  Star,
  Calendar,
  CarFront,
  FileText,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type HistoryRecord = {
  id: number;
  created_at: string;
  mode: string;
  predicted_price_usd: number;
  input_data: Record<string, unknown>;
};

type HistoryResponse = {
  success: boolean;
  total: number;
  history: HistoryRecord[];
};

type DisplayRecord = {
  id: number;
  name: string;
  details: string;
  price: number;
  livingArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  date: string;
  mode: string;
  inputData: Record<string, unknown>;
};

const formatPrice = (price: number) =>
  price.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

const formatArea = (area: number) =>
  `${area.toLocaleString("en-US")} sqft`;

const getNumber = (
  data: Record<string, unknown>,
  key: string
): number | null => {
  const value = data[key];

  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const getText = (
  data: Record<string, unknown>,
  key: string
): string => {
  const value = data[key];

  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  return String(value);
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString.replace(" ", "T"));

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const mapHistoryRecord = (record: HistoryRecord): DisplayRecord => {
  const data = record.input_data || {};

  const livingArea = getNumber(data, "GrLivArea");
  const bedrooms = getNumber(data, "BedroomAbvGr");

  const fullBath = getNumber(data, "FullBath");
  const halfBath = getNumber(data, "HalfBath");
  const basementFullBath = getNumber(data, "BsmtFullBath");
  const basementHalfBath = getNumber(data, "BsmtHalfBath");

  const hasBathroomData =
    fullBath !== null ||
    halfBath !== null ||
    basementFullBath !== null ||
    basementHalfBath !== null;

  const bathrooms = hasBathroomData
    ? (fullBath ?? 0) +
      0.5 * (halfBath ?? 0) +
      (basementFullBath ?? 0) +
      0.5 * (basementHalfBath ?? 0)
    : null;

  const details = [
    livingArea !== null ? formatArea(livingArea) : null,
    bedrooms !== null ? `${bedrooms} bedrooms` : null,
    bathrooms !== null ? `${bathrooms} bathrooms` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    id: record.id,
    name:
      record.mode === "Advanced"
        ? "Advanced Prediction"
        : "Quick Prediction",
    details: details || `${record.mode} property estimate`,
    price: record.predicted_price_usd,
    livingArea,
    bedrooms,
    bathrooms,
    date: formatDate(record.created_at),
    mode: record.mode,
    inputData: data,
  };
};

export default function HistoryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [history, setHistory] = useState<DisplayRecord[]>([]);
  const [selectedRecord, setSelectedRecord] =
    useState<DisplayRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/history`);

        if (!response.ok) {
          throw new Error("Unable to load prediction history.");
        }

        const data: HistoryResponse = await response.json();

        if (!data.success) {
          throw new Error("Failed to retrieve prediction history.");
        }

        setHistory(data.history.map(mapHistoryRecord));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading history."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredHistory = useMemo(() => {
    return history.filter((item) =>
      `${item.name} ${item.details} ${item.date} ${item.mode} ${formatPrice(
        item.price
      )}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );
  }, [history, searchTerm]);

  const averagePrice =
    history.length > 0
      ? history.reduce((sum, item) => sum + item.price, 0) /
        history.length
      : 0;

  const latestRecord = history[0];

  return (
    <div className="history-container history-page">
      <div className="eyebrow">YOUR ACTIVITY</div>
      <h1 className="subpage-title">Prediction History</h1>
      <p className="subpage-description">
        Review and track your previous property price estimates.
      </p>

      <div className="history-stats">
        <section className="content-card history-stat-card">
          <div className="history-stat-icon">
            <History size={20} />
          </div>
          <span>Total Predictions</span>
          <strong>{history.length}</strong>
          <small>Recorded estimates</small>
        </section>

        <section className="content-card history-stat-card">
          <div className="history-stat-icon">
            <DollarSign size={20} />
          </div>
          <span>Average Estimated Price</span>
          <strong>{formatPrice(averagePrice)}</strong>
          <small>Across recorded predictions</small>
        </section>

        <section className="content-card history-stat-card">
          <div className="history-stat-icon">
            <TrendingUp size={20} />
          </div>
          <span>Latest Estimate</span>
          <strong>
            {latestRecord
              ? formatPrice(latestRecord.price)
              : "No predictions yet"}
          </strong>
          <small>
            {latestRecord ? latestRecord.date : "Waiting for your first prediction"}
          </small>
        </section>
      </div>

      <section className="content-card subpage-card history-list-card">
        <div className="card-heading">
          <div className="card-title">
            <History size={21} />
            Recent Predictions
          </div>
          <span className="card-subtitle">
            {filteredHistory.length} records
          </span>
        </div>

        <div className="history-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search prediction..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <div className="history-list">
          {loading ? (
            <div className="history-empty">
              <Clock3 size={26} />
              <strong>Loading prediction history...</strong>
              <p>Please wait a moment.</p>
            </div>
          ) : error ? (
            <div className="history-empty">
              <X size={26} />
              <strong>Unable to load history</strong>
              <p>{error}</p>
            </div>
          ) : filteredHistory.length > 0 ? (
            filteredHistory.map((item) => (
              <div className="history-item" key={item.id}>
                <div className="history-icon">
                  <House size={21} />
                </div>

                <div className="history-info">
                  <strong>{item.name}</strong>
                  <p>{item.details}</p>
                  <small>
                    <CalendarDays size={13} />
                    {item.date}
                  </small>
                </div>

                <div className="history-result">
                  <strong className="history-price">
                    {formatPrice(item.price)}
                  </strong>
                  <button
                    type="button"
                    className="history-view-button"
                    onClick={() => setSelectedRecord(item)}
                  >
                    View details <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="history-empty">
              <Search size={26} />
              <strong>
                {history.length === 0
                  ? "No predictions yet"
                  : "No predictions found"}
              </strong>
              <p>
                {history.length === 0
                  ? "Your completed predictions will appear here."
                  : "Try searching with another keyword."}
              </p>
            </div>
          )}
        </div>
      </section>

      {selectedRecord && (
        <div
          className="history-modal-overlay"
          onClick={() => setSelectedRecord(null)}
        >
          <section
            className="history-modal history-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="history-modal-close"
              onClick={() => setSelectedRecord(null)}
              aria-label="Close details"
            >
              <X size={20} />
            </button>

            <div className="history-detail-header">
              <div className="history-modal-icon">
                <House size={23} />
              </div>

              <div>
                <span className="eyebrow">PREDICTION DETAILS</span>
                <h2 id="history-detail-title">
                  {selectedRecord.name}
                </h2>
                <span className="history-sample-label">
                  {selectedRecord.mode} Prediction
                </span>
              </div>
            </div>

            <div className="history-detail-price">
              <div>
                <span>ESTIMATED PROPERTY VALUE</span>
                <strong>{formatPrice(selectedRecord.price)}</strong>
              </div>
              <div className="history-detail-price-icon">
                <DollarSign size={23} />
              </div>
            </div>

            <div className="history-detail-section">
              <div className="history-detail-section-title">
                <House size={18} />
                Property Overview
              </div>

              <div className="history-detail-grid">
                <div className="history-detail-field">
                  <Ruler size={17} />
                  <div>
                    <span>Living Area</span>
                    <strong>
                      {selectedRecord.livingArea !== null
                        ? formatArea(selectedRecord.livingArea)
                        : "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="history-detail-field">
                  <BedDouble size={17} />
                  <div>
                    <span>Bedrooms</span>
                    <strong>
                      {selectedRecord.bedrooms ?? "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="history-detail-field">
                  <Bath size={17} />
                  <div>
                    <span>Bathrooms</span>
                    <strong>
                      {selectedRecord.bathrooms ?? "Not provided"}
                    </strong>
                  </div>
                </div>

                <div className="history-detail-field">
                  <Calendar size={17} />
                  <div>
                    <span>Prediction Date</span>
                    <strong>{selectedRecord.date}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="history-detail-section">
              <div className="history-detail-section-title">
                <FileText size={18} />
                Additional Information
              </div>

              <div className="history-detail-extra">
                <div>
                  <MapPin size={16} />
                  <span>Neighborhood</span>
                  <strong>
                    {getText(selectedRecord.inputData, "Neighborhood")}
                  </strong>
                </div>
                <div>
                  <Star size={16} />
                  <span>Overall Quality</span>
                  <strong>
                    {getText(selectedRecord.inputData, "OverallQual")}
                  </strong>
                </div>
                <div>
                  <Calendar size={16} />
                  <span>Year Built</span>
                  <strong>
                    {getText(selectedRecord.inputData, "YearBuilt")}
                  </strong>
                </div>
                <div>
                  <CarFront size={16} />
                  <span>Garage Capacity</span>
                  <strong>
                    {getText(selectedRecord.inputData, "GarageCars")}
                  </strong>
                </div>
              </div>
            </div>

            <div className="history-detail-summary">
              <div className="history-detail-section-title">
                <TrendingUp size={18} />
                Prediction Summary
              </div>
              <p>
                This {selectedRecord.mode.toLowerCase()} prediction
                was generated using the property information submitted
                to the machine learning model. The estimated property
                value is{" "}
                <strong>{formatPrice(selectedRecord.price)}</strong>.
              </p>
              <div className="history-detail-date">
                <Clock3 size={15} />
                Recorded on {selectedRecord.date}
              </div>
            </div>

            <p className="history-detail-disclaimer">
              This estimate was generated by the machine learning
              model and is provided for informational purposes.
            </p>

            <button
              type="button"
              className="history-detail-done"
              onClick={() => setSelectedRecord(null)}
            >
              Close Details
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
