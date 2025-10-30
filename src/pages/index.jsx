import Layout from "./Layout.jsx";

import ModelDashboard from "./ModelDashboard";

import ModelInvoices from "./ModelInvoices";

import AdminDashboard from "./AdminDashboard";

import AdminModels from "./AdminModels";

import ModelSchedule from "./ModelSchedule";

import ModelViralVideos from "./ModelViralVideos";

import ModelDocuments from "./ModelDocuments";

import ModelResources from "./ModelResources";

import ModelAnalytics from "./ModelAnalytics";

import AdminSchedules from "./AdminSchedules";

import AdminInvoices from "./AdminInvoices";

import AdminViralVideos from "./AdminViralVideos";

import AdminDocuments from "./AdminDocuments";

import AdminResources from "./AdminResources";

import AdminSettings from "./AdminSettings";

import AdminAnalytics from "./AdminAnalytics";

import ModelDashboardView from "./ModelDashboardView";

import AdminIntegrations from "./AdminIntegrations";

import _app from "./_app";

import ModelSettings from "./ModelSettings";

import RoleBasedHome from "../components/RoleBasedHome";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    ModelDashboard: ModelDashboard,
    
    ModelInvoices: ModelInvoices,
    
    AdminDashboard: AdminDashboard,
    
    AdminModels: AdminModels,
    
    ModelSchedule: ModelSchedule,
    
    ModelViralVideos: ModelViralVideos,
    
    ModelDocuments: ModelDocuments,
    
    ModelResources: ModelResources,
    
    ModelAnalytics: ModelAnalytics,
    
    AdminSchedules: AdminSchedules,
    
    AdminInvoices: AdminInvoices,
    
    AdminViralVideos: AdminViralVideos,
    
    AdminDocuments: AdminDocuments,
    
    AdminResources: AdminResources,
    
    AdminSettings: AdminSettings,
    
    AdminAnalytics: AdminAnalytics,
    
    ModelDashboardView: ModelDashboardView,
    
    AdminIntegrations: AdminIntegrations,
    
    _app: _app,
    
    ModelSettings: ModelSettings,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<RoleBasedHome />} />
                
                
                <Route path="/ModelDashboard" element={<ModelDashboard />} />
                
                <Route path="/ModelInvoices" element={<ModelInvoices />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/AdminModels" element={<AdminModels />} />
                
                <Route path="/ModelSchedule" element={<ModelSchedule />} />
                
                <Route path="/ModelViralVideos" element={<ModelViralVideos />} />
                
                <Route path="/ModelDocuments" element={<ModelDocuments />} />
                
                <Route path="/ModelResources" element={<ModelResources />} />
                
                <Route path="/ModelAnalytics" element={<ModelAnalytics />} />
                
                <Route path="/AdminSchedules" element={<AdminSchedules />} />
                
                <Route path="/AdminInvoices" element={<AdminInvoices />} />
                
                <Route path="/AdminViralVideos" element={<AdminViralVideos />} />
                
                <Route path="/AdminDocuments" element={<AdminDocuments />} />
                
                <Route path="/AdminResources" element={<AdminResources />} />
                
                <Route path="/AdminSettings" element={<AdminSettings />} />
                
                <Route path="/AdminAnalytics" element={<AdminAnalytics />} />
                
                <Route path="/ModelDashboardView" element={<ModelDashboardView />} />
                
                <Route path="/AdminIntegrations" element={<AdminIntegrations />} />
                
                <Route path="/_app" element={<_app />} />
                
                <Route path="/ModelSettings" element={<ModelSettings />} />

            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}