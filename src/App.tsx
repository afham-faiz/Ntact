import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { DeviceProvider } from './app/DeviceContext';
import { ToastProvider } from './components/Toast';
import { ClinicianHelpPage } from './features/clinician/ClinicianHelpPage';
import { ClinicianShell } from './features/clinician/ClinicianShell';
import { PatientRecordPage } from './features/clinician/PatientRecordPage';
import { ReportsPage } from './features/clinician/ReportsPage';
import { ReviewsPage } from './features/clinician/ReviewsPage';
import { RulesPage } from './features/clinician/RulesPage';
import { DevPage } from './features/dev/DevPage';
import { HomePage } from './features/home/HomePage';
import { WorklistPage } from './features/clinician/WorklistPage';
import { AssistScreen } from './features/patient/AssistScreen';
import { CheckInScreen } from './features/patient/CheckInScreen';
import { DeviceScreen } from './features/patient/DeviceScreen';
import { ExerciseHome, ExerciseReadyScreen, ExerciseSessionScreen } from './features/patient/ExerciseScreen';
import { HelpScreen } from './features/patient/HelpScreen';
import { MovementHome, MovementIntroScreen, MovementLiveScreen, MovementSessionScreen } from './features/patient/MovementScreen';
import { OnboardingScreen } from './features/patient/OnboardingScreen';
import { PatientFrame, PatientTabs } from './features/patient/PatientShell';
import { ProgressScreen } from './features/patient/ProgressScreen';
import { PresentPage } from './features/present/PresentPage';
import { TestScreen } from './features/patient/TestScreen';
import { TodayScreen } from './features/patient/TodayScreen';
import { WeeklyCheckInScreen } from './features/patient/WeeklyCheckInScreen';

/** Development server only: Vite drops this import from a build. */
const TrackingLab = import.meta.env.DEV ? lazy(() => import('./lab/TrackingLab').then((module) => ({ default: module.TrackingLab }))) : null;
const DesignBoard = import.meta.env.DEV ? lazy(() => import('./lab/design/DesignBoard').then((module) => ({ default: module.DesignBoard }))) : null;

function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-6 text-center">
      <div>
        <h1 className="display text-[28px] leading-9 text-ink">That page isn’t part of the prototype.</h1>
        <p className="mt-2 text-[15px] leading-6 text-ink-soft">Start from home to open the patient app or the clinician portal.</p>
        <Link to="/home" className="btn-primary mt-5 inline-flex min-h-12 items-center rounded-[12px] px-5 text-[15px] font-semibold text-white shadow-button">
          Go home
        </Link>
      </div>
    </main>
  );
}

export function App() {
  return (
    <DeviceProvider>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/dev" element={<DevPage />} />
          {/* Old addresses, kept working. */}
          <Route path="/demo" element={<Navigate to="/home" replace />} />
          <Route path="/demo/controls" element={<Navigate to="/dev" replace />} />
          <Route path="/present" element={<PresentPage />} />
          {TrackingLab ? (
            <Route
              path="/lab/tracking"
              element={
                <Suspense fallback={null}>
                  <TrackingLab />
                </Suspense>
              }
            />
          ) : null}
          {DesignBoard ? (
            <Route
              path="/lab/design"
              element={
                <Suspense fallback={null}>
                  <DesignBoard />
                </Suspense>
              }
            />
          ) : null}

          <Route element={<PatientFrame />}>
            <Route path="/onboarding" element={<OnboardingScreen />} />
            <Route path="/patient" element={<PatientTabs />}>
              <Route index element={<TodayScreen />} />
              <Route path="assist" element={<AssistScreen />} />
              <Route path="test" element={<TestScreen />} />
              <Route path="exercise" element={<ExerciseHome />} />
              <Route path="exercise/:exerciseId" element={<ExerciseReadyScreen />} />
              <Route path="exercise/:exerciseId/live" element={<ExerciseSessionScreen />} />
              <Route path="movement" element={<MovementHome />} />
              <Route path="movement/session/:sessionId" element={<MovementSessionScreen />} />
              <Route path="movement/:assessmentId" element={<MovementIntroScreen />} />
              <Route path="movement/:assessmentId/live" element={<MovementLiveScreen />} />
              <Route path="check-in" element={<CheckInScreen />} />
              <Route path="check-in/weekly" element={<WeeklyCheckInScreen />} />
              <Route path="progress" element={<ProgressScreen />} />
              <Route path="settings" element={<DeviceScreen />} />
              <Route path="device" element={<Navigate to="/patient/settings" replace />} />
              <Route path="help" element={<HelpScreen />} />
            </Route>
          </Route>

          <Route path="/clinician" element={<ClinicianShell />}>
            <Route index element={<WorklistPage />} />
            <Route path="patients/:id" element={<PatientRecordPage />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="rules" element={<RulesPage />} />
            <Route path="help" element={<ClinicianHelpPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </ToastProvider>
    </DeviceProvider>
  );
}
