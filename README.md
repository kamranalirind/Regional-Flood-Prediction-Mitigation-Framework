# 🌊 Regional Flood Prediction and Mitigation Framework

An AI-powered flood prediction and monitoring system designed to analyze environmental data and support flood-risk assessment across different districts of Sindh, Pakistan.

## 📌 Project Overview

The **Regional Flood Prediction and Mitigation Framework** is a Final Year Project (FYP) that aims to use Machine Learning and environmental data analysis to support flood prediction and risk monitoring.

The system analyzes environmental indicators such as rainfall, temperature, vegetation index (NDVI), snow index (NDSI), and historical surface-water information to identify flood-related patterns.

It provides a web-based dashboard where users can explore historical flood data, monitor environmental conditions, view prediction results, and access flood alerts.

## 🎯 Project Objectives

- Analyze historical flood and environmental data.
- Apply Machine Learning techniques for flood-risk prediction.
- Monitor environmental indicators across selected districts of Sindh.
- Provide an interactive dashboard for data visualization.
- Support early flood-risk awareness through prediction results and alerts.

## ✨ Key Features

- **Interactive Dashboard:** View flood-related statistics and environmental information.
- **Historical Flood Data:** Explore monthly historical records for selected districts.
- **Flood Prediction:** Generate flood-risk predictions using trained Machine Learning models.
- **Multiple ML Models:** Compare Linear Regression, Decision Tree, Random Forest, and Support Vector Regression (SVR).
- **Environmental Data Analysis:** Analyze rainfall, temperature, NDVI, and NDSI.
- **District-wise Monitoring:** Explore flood-related information for different districts.
- **Alert Management:** Display alerts based on defined flood-risk conditions.
- **Data Visualization:** Present trends and statistics through interactive charts.

## 🧠 Machine Learning Models

The project explores the following Machine Learning algorithms:

| Model | Purpose |
|---|---|
| Linear Regression | Predict numerical flood-related values |
| Decision Tree | Learn patterns from environmental indicators |
| Random Forest | Combine multiple decision trees for prediction |
| Support Vector Regression (SVR) | Model relationships between environmental inputs and target values |

Models are evaluated using appropriate performance metrics to assess their predictive performance.

## 🛰️ Data Sources and Environmental Indicators

The project uses Google Earth Engine (GEE) to prepare historical environmental datasets.

| Indicator | Description |
|---|---|
| CHIRPS | Rainfall / precipitation data |
| ERA5-Land | Temperature data |
| MODIS NDVI | Vegetation index |
| MODIS NDSI | Snow index |
| JRC Surface Water | Historical surface-water information |

**Dataset Coverage:**
- Region: Selected districts of Sindh, Pakistan
- Time Period: 2001–2021
- Temporal Resolution: Monthly
- Format: CSV

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- Tailwind CSS
- Vite

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- REST APIs
- JWT Authentication

### Machine Learning
- Python
- Pandas
- NumPy
- Scikit-learn
- Joblib

### Data Processing
- Google Earth Engine
- CHIRPS
- ERA5-Land
- MODIS
- JRC Global Surface Water

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Postman
- MongoDB Atlas

## 🏗️ System Architecture

The system follows a client-server architecture with a separate Machine Learning component.

```text
React Frontend
      |
      v
Node.js / Express Backend
      |
      +------> MongoDB Atlas
      |
      +------> Python ML Component
                       |
                       v
                Prediction Results
                       |
                       v
                 React Dashboard
```

## 📂 Project Structure

```text
Regional-Flood-Prediction/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── FYP2-Backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── seed/
│   ├── data/
│   ├── python/
│   ├── server.js
│   └── package.json
│
└── README.md
```

*Note: Adjust the folder names above if your repository uses a different structure.*


*Endpoints are subject to implementation and may change during development.*

## 📊 Expected Outcomes

- A centralized platform for historical flood-related data.
- Machine Learning-based flood-risk assessment.
- District-wise environmental monitoring.
- Visual representation of historical trends and predictions.
- Improved access to flood-related information for awareness and decision support.

## 🚀 Future Improvements

- Integration of real-time environmental data.
- Improved prediction accuracy using validated flood labels.
- Additional satellite and meteorological data sources.
- More advanced Machine Learning and Deep Learning models.
- Improved alert delivery and notification functionality.
- Deployment to a cloud hosting platform.

## ⚠️ Disclaimer

This project is developed for academic and research purposes. Predictions are intended to support flood-risk awareness and analysis. They should not be treated as official warnings or a replacement for information from authorized disaster-management authorities.


⭐ If you find this project interesting, feel free to explore the repository and follow its development.
