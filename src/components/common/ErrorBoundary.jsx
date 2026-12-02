import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('Render error', error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="center-screen">
        <div>
          <h1 className="page-title" style={{ fontSize: '2.6rem' }}>Something broke.</h1>
          <p className="page-sub" style={{ margin: '10px auto 20px' }}>{String(this.state.error.message || this.state.error)}</p>
          <button className="btn primary" onClick={() => { this.setState({ error: null }); window.location.assign('/'); }}>Back to library</button>
        </div>
      </div>
    );
  }
}
