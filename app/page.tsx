import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  House,
  Target,
  Gem,
  History,
  ChartColumnIncreasing,
  CircleCheck,
} from "lucide-react";

const stats = [
  {
    label: "AVERAGE SALE PRICE",
    value: "$180,921",
    note: "Ames Housing dataset",
    icon: ChartNoAxesCombined,
  },
  {
    label: "HOUSES ANALYZED",
    value: "1,460",
    note: "Historical records",
    icon: House,
  },
  {
    label: "MODEL R² SCORE",
    value: "91.45%",
    note: "Test set performance",
    icon: Target,
  },
  {
    label: "PREDICTION MAE",
    value: "$13,994",
    note: "Mean absolute error",
    icon: Gem,
  },
];

const predictions = [
  {
    name: "Modern Family House",
    details: "2,000 sqft · 3 bedrooms · 2 bathrooms",
    price: "$245,000",
    date: "Nov 18, 2026",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=250&q=80",
  },
  {
    name: "Suburban Residential",
    details: "1,650 sqft · 3 bedrooms · 2 bathrooms",
    price: "$198,500",
    date: "Nov 17, 2026",
    image:
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=250&q=80",
  },
  {
    name: "Traditional Family Home",
    details: "2,400 sqft · 4 bedrooms · 3 bathrooms",
    price: "$286,000",
    date: "Nov 16, 2026",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=250&q=80",
  },
];

function MiniChart() {
  return (
    <svg
      className="mini-chart"
      viewBox="0 0 90 45"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 40 L15 30 L23 34 L35 18 L45 25 L58 9 L69 16 L82 3 L89 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 40 L15 30 L23 34 L35 18 L45 25 L58 9 L69 16 L82 3 L89 7 L89 45 L2 45 Z"
        fill="currentColor"
        opacity=".10"
      />
    </svg>
  );
}

export default function Dashboard() {
  return (
    <div>
      {/* INTRODUCTION */}
      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="eyebrow">PROPERTY INTELLIGENCE PLATFORM</div>
          <h1>Welcome to Ames.</h1>
          <p>
            Discover property values through data-driven insights
            and intelligent price predictions.
          </p>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="stat-card" key={stat.label}>
              <div className="stat-icon">
                <Icon size={22} strokeWidth={2.2} />
              </div>

              <div className="stat-content">
                <div className="stat-label">{stat.label}</div>
                <div className="stat-value">{stat.value}</div>
                <div className="stat-note">
                  <span>↗</span>
                  {stat.note}
                </div>
              </div>

              <MiniChart />
            </article>
          );
        })}
      </section>

      {/* PROPERTY VALUATION BANNER */}
      <section className="promo-banner">
        <div className="promo-copy">
          <span className="promo-tag">SMART PROPERTY VALUATION</span>

          <h2>
            Discover what your <span>property is worth.</span>
          </h2>

          <p>
            Enter your property details and let our machine learning
            model estimate its market value based on historical data.
          </p>

          <Link href="/predict" className="primary-button">
            Start Predicting <ArrowRight size={17} />
          </Link>
        </div>

        <div className="promo-image" />

        <div className="estimated-value">
          <div className="estimated-value-icon">
            <House size={25} />
          </div>
          <div>
            <small>SAMPLE ESTIMATE</small>
            <strong>$245,000</strong>
          </div>
        </div>
      </section>

      {/* LOWER DASHBOARD */}
      <section className="dashboard-lower">
        {/* RECENT PREDICTIONS */}
        <article className="content-card">
          <div className="card-heading">
            <div>
              <div className="card-title">
                <History size={21} />
                Recent Predictions
              </div>
              <p className="card-subtitle">
                Your latest property valuations
              </p>
            </div>

            <Link href="/history" className="view-all">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          <div>
            {predictions.map((item) => (
              <div className="prediction-row" key={item.name}>
                <div
                  className="house-thumb"
                  style={{ backgroundImage: `url("${item.image}")` }}
                />

                <div>
                  <div className="prediction-name">{item.name}</div>
                  <div className="prediction-details">
                    {item.details}
                  </div>
                  <div className="prediction-details">{item.date}</div>
                </div>

                <div className="prediction-price">
                  {item.price}
                  <div>
                    <span className="completed">Sample</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* MODEL PERFORMANCE */}
        <article className="content-card">
          <div className="card-heading">
            <div>
              <div className="card-title">
                <ChartColumnIncreasing size={21} />
                Model Performance
              </div>
              <p className="card-subtitle">
                Final model evaluation
              </p>
            </div>

            <span className="view-all">Test Set</span>
          </div>

          <div className="performance-layout">
            <div className="donut-wrap">
              <div className="donut-chart">
                <div className="donut-label">
                  <strong>91.45%</strong>
                  <span>R² Score</span>
                </div>
              </div>
            </div>

            <div className="metric-list">
              <div className="metric-item">
                <span>Mean Absolute Error</span>
                <strong>$13,994</strong>
              </div>

              <div className="metric-item">
                <span>Root Mean Squared Error</span>
                <strong>$25,513</strong>
              </div>

              <div className="metric-item">
                <span>Validation R² Score</span>
                <strong>93.96%</strong>
              </div>
            </div>
          </div>

          <div className="performance-note">
            <CircleCheck size={17} />
            Strong performance on unseen test data
          </div>
        </article>
      </section>

      {/* ABOUT PROJECT */}
      <section className="about-strip">
        <div className="eyebrow">ABOUT THE PROJECT</div>
        <h3>Data-driven insights for better property decisions.</h3>
        <p>
          An academic machine learning project using the Ames Housing
          dataset and a Quantile Regression model to estimate residential
          property prices from housing characteristics.
        </p>
      </section>

      <footer className="dashboard-footer">
        © 2026 AMES PROPERTY INTELLIGENCE
      </footer>
    </div>
  );
}