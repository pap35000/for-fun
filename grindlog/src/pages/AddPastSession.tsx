import { PastSessionForm } from '../components/PastSessionForm';

export function AddPastSession() {
  return (
    <div className="page">
      <h1>Add a past session</h1>
      <div className="card">
        <p className="muted">Add a session you already played by entering its totals. Fields marked * are required.</p>
        <PastSessionForm />
      </div>
    </div>
  );
}
