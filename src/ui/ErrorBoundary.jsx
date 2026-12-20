import { Component } from 'react'
import { strings } from '../strings.js'
import './ui.css'

/** Props: children; catches render errors and offers a local retry. */
export class ErrorBoundary extends Component {
  state = { hasError: false }
  static getDerivedStateFromError() { return { hasError: true } }
  componentDidCatch(error, info) { if (import.meta.env.DEV) console.error('Application render error', error, info) }
  retry = () => this.setState({ hasError: false })
  render() {
    if (!this.state.hasError) return this.props.children
    return <main className="error-boundary-page" role="alert"><div className="error-boundary-card"><span className="eyebrow">{strings.errors.eyebrow}</span><h1>{strings.errors.title}</h1><p>{strings.errors.description}</p><button className="button button-primary" type="button" onClick={this.retry}>{strings.errors.retry}</button></div></main>
  }
}
