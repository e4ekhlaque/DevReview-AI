import { useEffect, useRef, useState } from 'react'
import { apiRequest, clearAccessToken, getAccessToken, setAccessToken } from './api.js'
import './App.css'

const appStartTime = Date.now()

const icons = {
  grid: 'M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z',
  repo: 'M5 3.5h14v17H5v-17Zm4 3h6M9 11h6M9 15h3',
  code: 'm8 9-4 3 4 3m8-6 4 3-4 3m-3-9-2 12',
  chart: 'M4 19V9m5 10V5m6 14v-7m5 7V3',
  settings: 'M12 15.5A3.5 3.5 0 1 0 12 8a3.5 3.5 0 0 0 0 7.5ZM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.42 1.42-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2v-.48A1.7 1.7 0 0 0 12.38 18a1.7 1.7 0 0 0-1.88.34l-.06.06-1.42-1.42.06-.06A1.7 1.7 0 0 0 9.42 15a1.7 1.7 0 0 0-1.56-1.03H7.4v-2h.46A1.7 1.7 0 0 0 9.42 10.9a1.7 1.7 0 0 0-.34-1.88l-.06-.06L10.44 7.54l.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 13.4 6.38V6h2v.38A1.7 1.7 0 0 0 16.44 7.94a1.7 1.7 0 0 0 1.88-.34l.06-.06 1.42 1.42-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.96 12h.44v2h-.44A1.7 1.7 0 0 0 19.4 15Z',
  search: 'm20 20-4.2-4.2m1.7-5.3a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-8 12h4',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  branch: 'M7 4v11a4 4 0 0 0 4 4h6m-3-3 3 3-3 3M7 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  file: 'M14 3H6v18h12V7l-4-4Zm0 0v4h4M9 12h6M9 16h6',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  sparkle: 'm12 3 1.3 4.2L18 9l-4.7 1.8L12 15l-1.3-4.2L6 9l4.7-1.8L12 3Zm7 11 .7 2.3L22 17l-2.3.7L19 20l-.7-2.3L16 17l2.3-.7L19 14Z',
  logout: 'M10 5H5v14h5m4-4 4-3-4-3m4 3H9',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}

function Icon({ name, size = 20, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  )
}

function Sidebar({ active, setActive, onLogout, user }) {
  const nav = [
    ['Overview', 'grid'],
    ['Repositories', 'repo'],
    ['Code Reviews', 'code'],
    ['Analytics', 'chart'],
  ]
  return (
    <aside className="sidebar">
      <button className="brand" onClick={() => setActive('Overview')} aria-label="Go to overview">
        <span className="brand-mark"><Icon name="code" size={21} /></span>
        <span>DevReview-<span>AI</span></span>
      </button>
      <nav className="side-nav" aria-label="Main navigation">
        <p className="nav-label">WORKSPACE</p>
        {nav.map(([label, icon]) => (
          <button key={label} title={label} aria-label={label} aria-current={active === label ? 'page' : undefined} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => setActive(label)}>
            <Icon name={icon} size={19} />
            <span>{label}</span>
            {label === 'Code Reviews' && <span className="nav-badge">3</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className={`nav-item ${active === 'Settings' ? 'active' : ''}`} title="Settings" aria-label="Settings" aria-current={active === 'Settings' ? 'page' : undefined} onClick={() => setActive('Settings')}>
          <Icon name="settings" size={19} /><span>Settings</span>
        </button>
        <div className="profile">
          <div className="avatar">{user.email.slice(0, 2).toUpperCase()}</div>
          <div><strong>{user.email}</strong><span>Workspace member</span></div>
          <button className="icon-button" aria-label="Log out" onClick={onLogout}><Icon name="logout" size={18} /></button>
        </div>
      </div>
    </aside>
  )
}

function Header({ search, setSearch, title, subtitle, notificationsOpen, onToggleNotifications }) {
  return (
    <header className="topbar">
      <div className="page-heading"><h1>{title}</h1><p>{subtitle}</p></div>
      <div className="header-actions">
        <label className="search-box">
          <Icon name="search" size={18} />
          <input aria-label="Search repositories and pull requests" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." />
          <kbd>⌘ K</kbd>
        </label>
        <button className="icon-button notification" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={onToggleNotifications}><Icon name="bell" size={19} /><span /></button>
        {notificationsOpen && <div className="notification-popover"><strong>Notifications</strong><p>Your workspace is up to date.</p><p>3 pull requests are ready for review.</p></div>}
      </div>
    </header>
  )
}

function AuthScreen({ onAuthenticate, initialError }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(initialError || '')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onAuthenticate(mode, { email, password })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand"><span className="brand-mark"><Icon name="code" size={21} /></span><span>DevReview-<span>AI</span></span></div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="auth-intro">{mode === 'login' ? 'Sign in to your code review workspace.' : 'Register to connect repositories and review pull requests.'}</p>
        <form onSubmit={submit}>
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
          {mode === 'register' && <p className="auth-hint">Use at least 8 characters.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <button className="auth-switch" onClick={() => { setMode((current) => current === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Sign in'}
        </button>
      </section>
    </main>
  )
}

function languageColor(language) {
  const colors = {
    TypeScript: '#3178c6',
    JavaScript: '#f7df1e',
    Python: '#3776ab',
    Go: '#00add8',
    Rust: '#ce422b',
  }
  return colors[language] || '#8b8d9b'
}

function relativeTime(value) {
  const age = Math.max(0, Date.now() - new Date(value).getTime())
  const minutes = Math.floor(age / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  return `${Math.floor(hours / 24)} days ago`
}

function Overview({ search, setActive, onSelectReview, summary, reviewHistory, repositoryList, onConnect, onRemoveRepository, notify }) {
  const [filter, setFilter] = useState('All')
  const searchTerm = search.trim().toLowerCase()
  const filteredRepositories = repositoryList.filter((repo) => (
    (filter === 'All' || (repo.language || 'Unknown') === filter) && repo.name.toLowerCase().includes(searchTerm)
  ))
  const filteredReviews = reviewHistory.filter((review) => (
    `${review.title} ${review.repository_name} ${review.author}`.toLowerCase().includes(searchTerm)
  ))
  const recentReviews = [...reviewHistory].slice(0, 3)

  return (
    <>
      <section className="metrics-grid">
        {[
          ['Pull requests', summary.open_pull_requests, 'purple', '↑'],
          ['Reviews completed', summary.reviews_completed, 'blue', '✓'],
          ['Issues found', summary.findings, 'orange', '!'],
          ['Avg. review score', summary.reviews_completed ? `${summary.average_score}%` : '—', 'green', '★'],
        ].map(([label, value, tone, symbol]) => (
          <article className="metric-card" key={label}>
            <div className={`metric-icon ${tone}`}>{symbol}</div>
            <div className="metric-content"><span>{label}</span><strong>{value}</strong></div>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel review-panel">
          <div className="panel-header">
            <div><h2>Recent reviews</h2><p>Completed code reviews in your workspace</p></div>
            <button className="text-button" onClick={() => setActive('Code Reviews')}>View all <Icon name="arrow" size={16} /></button>
          </div>
          <div className="review-list">
            {filteredReviews.slice(0, 4).map((review) => (
              <button className="review-row" key={review.id} onClick={() => { onSelectReview(review.id); setActive('Code Reviews') }}>
                <div className="repo-avatar"><Icon name="repo" size={18} /></div>
                <div className="review-main">
                  <div className="review-title"><strong>{review.title}</strong><span className="status approved">Completed</span></div>
                  <div className="review-meta"><span>{review.repository_name} #{review.pull_number}</span><i>•</i><span>{review.author}</span><i>•</i><span>{relativeTime(review.created_at)}</span></div>
                </div>
                <div className="review-comments"><span>◉</span>{review.findings.length}</div>
                <Icon name="arrow" size={17} className="row-arrow" />
              </button>
            ))}
            {filteredReviews.length === 0 && <p className="empty-state">No reviews yet. Connect a public repository and run a review to see results here.</p>}
          </div>
        </article>

        <article className="panel activity-panel">
          <div className="panel-header"><div><h2>Recent activity</h2><p>Your latest updates</p></div><button className="icon-button" aria-label="More activity" onClick={() => notify('You are viewing the latest workspace activity.')}><Icon name="more" size={18} /></button></div>
          <div className="activity-list">
            {recentReviews.map((review) => (
              <div className="activity-row" key={review.id}>
                <span className="activity-dot purple" />
                <div><strong>Review completed</strong><p>{review.repository_name} · {review.findings.length} findings</p></div>
                <time>{relativeTime(review.created_at)}</time>
              </div>
            ))}
            {recentReviews.length === 0 && <p className="empty-state">No recent activity.</p>}
          </div>
        </article>
      </section>

      <section className="panel repositories-panel">
        <div className="panel-header">
          <div><h2>Repositories</h2><p>Connected repositories and health</p></div>
          <div className="filter-actions">
            <div className="filters">
              {['All', ...new Set(repositoryList.map((repo) => repo.language || 'Unknown'))].map((item) => (
                <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}</button>
              ))}
            </div>
            <button className="primary-button" onClick={onConnect}><Icon name="plus" size={17} />Connect repository</button>
          </div>
        </div>
        <div className="repository-grid">
          {filteredRepositories.map((repo) => (
            <article className="repository-card" key={repo.name}>
              <div className="repo-card-top">
                <div className="repo-icon"><Icon name="repo" size={18} /></div>
                <button className="icon-button" aria-label={`Remove ${repo.full_name}`} title="Remove repository" onClick={() => onRemoveRepository(repo)}><Icon name="close" size={17} /></button>
              </div>
              <h3>{repo.name}</h3>
              <div className="language"><span style={{ background: languageColor(repo.language) }} />{repo.language || 'Unknown'}</div>
              <div className="repo-stats">
                <div><strong>{repo.open_pull_requests}</strong><span>Open PRs</span></div>
                <div><strong>{reviewHistory.filter((review) => review.repository_id === repo.id).length}</strong><span>Reviews</span></div>
                <div><strong>{repo.default_branch}</strong><span>Default branch</span></div>
              </div>
              <p className="updated">Connected {relativeTime(repo.created_at)}</p>
            </article>
          ))}
          {filteredRepositories.length === 0 && <p className="empty-state">No repositories match your filters.</p>}
        </div>
      </section>
    </>
  )
}

function Repositories({ search, repositoryList, reviewHistory, onConnect, onRemoveRepository }) {
  const visible = repositoryList.filter((repo) => `${repo.owner || ''}/${repo.name}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <section className="panel page-panel">
      <div className="panel-header"><div><h2>Connected repositories</h2><p>Manage your code review integrations</p></div><button className="primary-button" onClick={onConnect}><Icon name="plus" size={17} />Connect repository</button></div>
      <div className="repository-grid large">
        {visible.map((repo) => (
          <article className="repository-card" key={repo.name}>
            <div className="repo-card-top"><div className="repo-icon"><Icon name="repo" size={18} /></div><button className="icon-button" aria-label={`Remove ${repo.full_name}`} title="Remove repository" onClick={() => onRemoveRepository(repo)}><Icon name="close" size={17} /></button></div>
            <h3>{repo.full_name}</h3><div className="language"><span style={{ background: languageColor(repo.language) }} />{repo.language || 'Unknown'}</div>
            <div className="repo-stats"><div><strong>{repo.open_pull_requests}</strong><span>Open PRs</span></div><div><strong>{reviewHistory.filter((review) => review.repository_id === repo.id).length}</strong><span>Reviews</span></div><div><strong>{repo.default_branch}</strong><span>Default branch</span></div></div>
            <p className="updated">Connected {relativeTime(repo.created_at)}</p>
          </article>
        ))}
        {visible.length === 0 && <p className="empty-state">No repositories match your search.</p>}
      </div>
    </section>
  )
}

function NewReviewDialog({ repositories, onClose, onRun }) {
  const [repositoryId, setRepositoryId] = useState(repositories[0]?.id || '')
  const [pullRequests, setPullRequests] = useState([])
  const [loadedRepositoryId, setLoadedRepositoryId] = useState('')
  const [pullNumber, setPullNumber] = useState('')
  const [running, setRunning] = useState(false)
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!repositoryId) return () => { active = false }
    apiRequest(`/repositories/${repositoryId}/pull-requests`)
      .then((items) => {
        if (!active) return
        setPullRequests(items)
        setLoadedRepositoryId(repositoryId)
        setPullNumber(items[0] ? String(items[0].number) : '')
      })
      .catch((requestError) => {
        if (active) {
          setPullRequests([])
          setPullNumber('')
          setLoadedRepositoryId(repositoryId)
          setError(requestError.message)
        }
      })
    return () => { active = false }
  }, [repositoryId])

  const loadingPulls = Boolean(repositoryId) && loadedRepositoryId !== repositoryId
  const currentPullRequests = loadedRepositoryId === repositoryId ? pullRequests : []
  const selectedRepository = repositories.find((repository) => repository.id === repositoryId)

  async function submit(event) {
    event.preventDefault()
    if (!consent) {
      setError('Confirm that you want to send this pull request diff to the configured AI provider.')
      return
    }
    const number = Number(pullNumber)
    if (!Number.isInteger(number) || number < 1) {
      setError('Choose a valid pull request.')
      return
    }
    setRunning(true)
    setError('')
    try {
      await onRun({ repository_id: repositoryId, pull_number: number })
    } catch (requestError) {
      setError(requestError.message)
      setRunning(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !running) onClose() }}>
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="review-dialog-title">
        <div className="dialog-heading"><div><h2 id="review-dialog-title">Review a pull request</h2><p>Choose an open pull request from a connected public repository.</p></div><button className="icon-button" aria-label="Close dialog" disabled={running} onClick={onClose}><Icon name="close" size={18} /></button></div>
        {repositories.length === 0 ? <p className="empty-state">Connect a public GitHub repository before starting a review.</p> : (
          <form onSubmit={submit}>
            <label className="dialog-label" htmlFor="review-repository">Repository</label>
            <select id="review-repository" value={repositoryId} onChange={(event) => {
              setRepositoryId(event.target.value)
              setPullRequests([])
              setPullNumber('')
              setLoadedRepositoryId('')
              setError('')
            }} disabled={running}>
              {repositories.map((repository) => <option key={repository.id} value={repository.id}>{repository.full_name}</option>)}
            </select>
            <label className="dialog-label" htmlFor="review-pull-request">Open pull request</label>
            <select id="review-pull-request" value={pullNumber} onChange={(event) => { setPullNumber(event.target.value); setError('') }} disabled={loadingPulls || running || currentPullRequests.length === 0}>
              <option value="" disabled>{loadingPulls ? 'Loading pull requests…' : currentPullRequests.length ? 'Select an open pull request' : 'No open pull requests'}</option>
              {currentPullRequests.map((pullRequest) => <option key={pullRequest.number} value={pullRequest.number}>#{pullRequest.number} · {pullRequest.title}</option>)}
            </select>
            {loadingPulls && <p className="dialog-note">Loading open pull requests from GitHub…</p>}
            {!loadingPulls && currentPullRequests.length === 0 && !error && selectedRepository && (
              <div className="dialog-note dialog-empty-pulls" role="status">
                <p>No open pull requests were found for <strong>{selectedRepository.full_name}</strong>.</p>
                <a href={`https://github.com/${selectedRepository.full_name}/pulls`} target="_blank" rel="noreferrer">Create or view a pull request on GitHub</a>
                <span>After creating one, close and reopen this dialog to refresh the list.</span>
              </div>
            )}
            <label className="consent-row"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={running} /><span>I understand that the pull request diff will be sent to the configured AI provider for analysis.</span></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="dialog-actions"><button type="button" className="secondary-button" onClick={onClose} disabled={running}>Cancel</button><button type="submit" className="primary-button" disabled={running || loadingPulls || !currentPullRequests.length}><Icon name="sparkle" size={16} />{running ? 'Reviewing…' : 'Run AI review'}</button></div>
          </form>
        )}
      </section>
    </div>
  )
}

function CodeReviews({ search, repositories, reviews, onReviewCreated, onNotify, selectedReviewId, onSelectReview }) {
  const [tab, setTab] = useState('Overview')
  const [dialogOpen, setDialogOpen] = useState(false)
  const visible = reviews.filter((review) => `${review.title} ${review.repository_name} ${review.author}`.toLowerCase().includes(search.toLowerCase()))
  const selected = reviews.find((review) => review.id === selectedReviewId)
  const current = selected && visible.some((review) => review.id === selected.id) ? selected : visible[0]
  const files = current ? [...new Set(current.findings.map((finding) => finding.file_path))] : []

  async function runReview(payload) {
    const review = await apiRequest('/reviews', { method: 'POST', body: payload })
    onReviewCreated(review)
    setDialogOpen(false)
    setTab('Overview')
    onNotify('AI review completed and saved.')
  }

  async function toggleFinding(finding) {
    try {
      const updated = await apiRequest(`/reviews/${current.id}/findings/${finding.id}`, {
        method: 'PATCH',
        body: { resolved: !finding.resolved },
      })
      onReviewCreated(updated)
      onNotify(finding.resolved ? 'Finding reopened.' : 'Finding marked resolved.')
    } catch (error) {
      onNotify(error.message)
    }
  }

  async function sendFeedback(rating) {
    try {
      await apiRequest(`/reviews/${current.id}/feedback`, {
        method: 'POST',
        body: { rating },
      })
      onNotify('Thanks for your feedback.')
    } catch (error) {
      onNotify(error.message)
    }
  }

  return (
    <>
      <section className="review-workspace">
        <aside className="review-list-panel panel">
          <div className="panel-header"><div><h2>Review history</h2><p>{visible.length} saved reviews</p></div><button className="icon-button" title="Start a review" aria-label="Start a review" onClick={() => setDialogOpen(true)}><Icon name="plus" size={18} /></button></div>
          {visible.map((review) => (
            <button key={review.id} className={`pr-select ${current?.id === review.id ? 'selected' : ''}`} onClick={() => { onSelectReview(review.id); setTab('Overview') }}>
              <span className="pr-icon"><Icon name="check" size={15} /></span><div><strong>{review.title}</strong><p>{review.repository_name} · #{review.pull_number}</p></div>
            </button>
          ))}
          {visible.length === 0 && <p className="empty-state">No saved reviews match your search.</p>}
        </aside>
        {current ? <article className="panel review-detail">
          <div className="detail-header">
            <div><span className="detail-repo">{current.repository_name} · #{current.pull_number}</span><h2>{current.title}</h2></div>
            <button className="primary-button" onClick={() => setDialogOpen(true)} disabled={!repositories.length}><Icon name="sparkle" size={17} />New review</button>
          </div>
          <div className="detail-meta"><span className="avatar small">{current.author.slice(0, 2).toUpperCase()}</span><strong>{current.author}</strong><span>reviewed {relativeTime(current.created_at)}</span><span className="branch"><Icon name="branch" size={15} />{current.branch}</span></div>
          <div className="detail-tabs">{['Overview', 'Files flagged', 'AI findings'].map((item) => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}{item === 'AI findings' && <span>{current.findings.length}</span>}</button>)}</div>
          {tab === 'AI findings' ? (
            <div className="findings">
              {current.findings.map((finding) => (
                <div className={`finding ${finding.resolved ? 'resolved' : ''}`} key={finding.id}>
                  <span className={`severity ${finding.severity}`}>{finding.severity}</span>
                  <div><strong>{finding.title}</strong><p>{finding.file_path}{finding.line_start ? ` · line ${finding.line_start}` : ''}</p><p>{finding.description}</p></div>
                  <button className="icon-button" aria-label={finding.resolved ? 'Reopen finding' : 'Mark finding resolved'} title={finding.resolved ? 'Reopen' : 'Mark resolved'} onClick={() => toggleFinding(finding)}><Icon name={finding.resolved ? 'check' : 'arrow'} size={16} /></button>
                </div>
              ))}
              {current.findings.length === 0 && <p className="empty-state">No actionable issues were found.</p>}
            </div>
          ) : tab === 'Files flagged' ? (
            <div className="files">{files.map((file) => <div key={file}><Icon name="file" size={17} /><strong>{file}</strong></div>)}{files.length === 0 && <p className="empty-state">No files were flagged.</p>}</div>
          ) : (
            <div className="review-overview"><div className="score-ring"><span>{current.score}</span><small>/100</small></div><div><h3>Review summary</h3><p>{current.summary}</p><div className="overview-tags"><span>{current.findings.length} findings</span><span>{files.length} files flagged</span><span>{current.status}</span></div><div className="feedback-actions"><span>Was this review useful?</span><button className="secondary-button" onClick={() => sendFeedback('helpful')}>Helpful</button><button className="secondary-button" onClick={() => sendFeedback('not_helpful')}>Not helpful</button></div></div></div>
          )}
        </article> : <article className="panel review-detail empty-review"><Icon name="sparkle" size={28} /><h2>No reviews yet</h2><p>Connect a public GitHub repository, then run an AI review on an open pull request.</p><button className="primary-button" onClick={() => setDialogOpen(true)} disabled={!repositories.length}><Icon name="sparkle" size={17} />Start a review</button>{!repositories.length && <span>Connect a repository first.</span>}</article>}
      </section>
      {dialogOpen && <NewReviewDialog repositories={repositories} onClose={() => setDialogOpen(false)} onRun={runReview} />}
    </>
  )
}

function SoftSelect({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function closeMenu(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [])

  return (
    <div className="soft-select" ref={menuRef}>
      <button
        type="button"
        className={open ? 'soft-select-trigger open' : 'soft-select-trigger'}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{value}</span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div className="soft-select-menu" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={value === option}
              key={option}
              className={value === option ? 'selected' : ''}
              onClick={() => {
                onChange(option)
                setOpen(false)
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Analytics({ reviewHistory }) {
  const [period, setPeriod] = useState('Last 30 days')
  const dayCount = period === 'Last 7 days' ? 7 : 30
  const bucketCount = period === 'Last 7 days' ? 7 : 12
  const bucketWidth = dayCount * 24 * 60 * 60 * 1000 / bucketCount
  const cutoff = appStartTime - dayCount * 24 * 60 * 60 * 1000
  const reviewCounts = Array.from({ length: bucketCount }, () => 0)
  const findingCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 }

  reviewHistory.forEach((review) => {
    const created = new Date(review.created_at).getTime()
    const bucket = Math.floor((created - cutoff) / bucketWidth)
    if (bucket >= 0 && bucket < bucketCount) reviewCounts[bucket] += 1
    review.findings.forEach((finding) => {
      findingCounts[finding.severity] = (findingCounts[finding.severity] || 0) + 1
    })
  })

  const highestCount = Math.max(...reviewCounts, 1)
  const chartValues = reviewCounts.map((count) => count === 0 ? 3 : Math.max(12, count / highestCount * 92))
  const findingTotal = Object.values(findingCounts).reduce((total, count) => total + count, 0)
  const severityRows = Object.entries(findingCounts).map(([name, count], index) => ({
    name: name[0].toUpperCase() + name.slice(1),
    value: findingTotal ? Math.round(count / findingTotal * 100) : 0,
    tone: ['purple', 'orange', 'blue', 'green', 'blue'][index],
  }))

  return (
    <section className="analytics-layout">
      <article className="panel chart-panel"><div className="panel-header"><div><h2>Review activity</h2><p>Reviews from the {period.toLowerCase()}</p></div><SoftSelect label="Chart period" value={period} options={['Last 30 days', 'Last 7 days']} onChange={setPeriod} /></div><div className="bar-chart">{chartValues.map((height, i) => <div key={i}><span style={{ height: `${height}%` }} /><small>{i % 2 === 0 ? `${i + 1}` : ''}</small></div>)}</div></article>
      <article className="panel issue-panel"><div className="panel-header"><div><h2>Finding severity</h2><p>{findingTotal} findings from saved reviews</p></div></div>{severityRows.map(({ name, value, tone }) => <div className="issue-row" key={name}><div><strong>{name}</strong><span>{value}%</span></div><div className="progress"><span className={tone} style={{ width: `${value}%` }} /></div></div>)}</article>
    </section>
  )
}

function Settings({ settings, setSettings, savedSettings, onSave, notify, onLogout }) {
  function update(field, value) {
    setSettings((current) => ({ ...current, [field]: value }))
  }

  return (
    <section className="panel settings-panel">
      <div className="panel-header"><div><h2>Workspace settings</h2><p>Configure your DevReview-AI workspace</p></div></div>
      <form onSubmit={(event) => { event.preventDefault(); onSave() }}>
        <div className="settings-grid">
          <label>Workspace name<input required value={settings.workspaceName} onChange={(event) => update('workspaceName', event.target.value)} /></label>
          <label>Default review model<SoftSelect label="Default review model" value={settings.reviewModel} options={['Fast', 'Balanced', 'Deep analysis']} onChange={(value) => update('reviewModel', value)} /></label>
          <label>Minimum severity<SoftSelect label="Minimum severity" value={settings.severity} options={['Low', 'Medium', 'High']} onChange={(value) => update('severity', value)} /></label>
          <label>Notification email<input required type="email" value={settings.email} onChange={(event) => update('email', event.target.value)} /></label>
        </div>
        <div className="settings-toggle"><div><strong>Automatic review preference</strong><p>Webhook setup is required before incoming pull requests can trigger reviews.</p></div><button type="button" className={`toggle ${settings.autoReview ? 'active' : ''}`} aria-label="Toggle automatic reviews" aria-pressed={settings.autoReview} onClick={() => update('autoReview', !settings.autoReview)}><span /></button></div>
        <div className="settings-actions"><button type="button" className="secondary-button" onClick={() => { setSettings(savedSettings); notify('Unsaved settings were discarded.') }}>Cancel</button><button type="submit" className="primary-button">Save changes</button></div>
      </form>
      <div className="settings-account">
        <div><strong>Account</strong><p>Sign out of your DevReview-AI workspace</p></div>
        <button type="button" className="logout-button" onClick={onLogout}><Icon name="logout" size={17} />Log out</button>
      </div>
    </section>
  )
}

function ConnectRepositoryDialog({ onClose, onConnect }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const input = value.trim().replace(/\.git$/i, '')
    let path = input
    if (/^https?:\/\//i.test(input)) {
      try {
        const url = new URL(input)
        if (url.hostname.toLowerCase() !== 'github.com') {
          setError('Enter a GitHub repository URL or owner/repository.')
          return
        }
        path = url.pathname.replace(/^\/|\/$/g, '')
      } catch {
        setError('Enter a valid GitHub repository URL or owner/repository.')
        return
      }
    }

    if (!/^[\w.-]+\/[\w.-]+$/.test(path)) {
      setError('Use the format owner/repository.')
      return
    }

    try {
      await onConnect(path)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="connect-title">
        <div className="dialog-heading"><div><h2 id="connect-title">Connect a repository</h2><p>Add a public GitHub repository to your workspace.</p></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" size={18} /></button></div>
        <form onSubmit={submit}>
          <label className="dialog-label" htmlFor="repository-input">GitHub repository</label>
          <input id="repository-input" autoFocus value={value} onChange={(event) => { setValue(event.target.value); setError('') }} placeholder="owner/repository or https://github.com/owner/repository" />
          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="dialog-note">Only public repositories can be connected. The backend checks that the repository exists before saving it.</p>
          <div className="dialog-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><Icon name="plus" size={16} />Connect</button></div>
        </form>
      </section>
    </div>
  )
}

function Toast({ message, onClose }) {
  if (!message) return null
  return <div className="toast" role="status">{message}<button className="icon-button" aria-label="Dismiss notification" onClick={onClose}><Icon name="close" size={16} /></button></div>
}

function App() {
  const [active, setActive] = useState('Overview')
  const [search, setSearch] = useState('')
  const [accessToken, setAuthToken] = useState(getAccessToken)
  const [authStatus, setAuthStatus] = useState(accessToken ? 'checking' : 'signed-out')
  const [authError, setAuthError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [dataReady, setDataReady] = useState(false)
  const [repositoryList, setRepositoryList] = useState([])
  const [reviewHistory, setReviewHistory] = useState([])
  const [selectedReviewId, setSelectedReviewId] = useState(null)
  const [summary, setSummary] = useState({
    repositories: 0,
    open_pull_requests: 0,
    reviews_completed: 0,
    findings: 0,
    average_score: 0,
  })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [toast, setToast] = useState('')
  const defaultSettings = {
    workspaceName: 'My workspace',
    reviewModel: 'Balanced',
    severity: 'Low',
    email: '',
    autoReview: false,
  }
  const [savedSettings, setSavedSettings] = useState(defaultSettings)
  const [settings, setSettings] = useState(defaultSettings)
  const toastTimer = useRef(null)

  function notify(message) {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 3500)
  }

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  useEffect(() => {
    let activeEffect = true
    if (!accessToken) return () => { activeEffect = false }

    apiRequest('/auth/me')
      .then((user) => {
        if (!activeEffect) return
        setCurrentUser(user)
        setAuthStatus('authenticated')
        setAuthError('')
      })
      .catch((error) => {
        if (!activeEffect) return
        clearAccessToken()
        setAuthToken(null)
        setAuthStatus('signed-out')
        setAuthError(error.status === 401 ? '' : error.message)
      })
    return () => { activeEffect = false }
  }, [accessToken])

  useEffect(() => {
    let activeEffect = true
    if (authStatus !== 'authenticated') return () => { activeEffect = false }
    Promise.all([
      apiRequest('/repositories'),
      apiRequest('/reviews'),
      apiRequest('/dashboard/summary'),
      apiRequest('/settings'),
    ])
      .then(([repositories, reviews, dashboard, saved]) => {
        if (!activeEffect) return
        setRepositoryList(repositories)
        setReviewHistory(reviews)
        setSummary(dashboard)
        const nextSettings = {
          workspaceName: saved.workspace_name,
          reviewModel: saved.review_model,
          severity: saved.minimum_severity,
          email: saved.notification_email,
          autoReview: saved.auto_review,
        }
        setSettings(nextSettings)
        setSavedSettings(nextSettings)
        setDataReady(true)
      })
      .catch((error) => {
        if (!activeEffect) return
        if (error.status === 401) {
          clearAccessToken()
          setAuthToken(null)
          setAuthStatus('signed-out')
          return
        }
        setDataReady(true)
        notify(error.message)
      })
    return () => { activeEffect = false }
  }, [authStatus])

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.querySelector('.search-box input')?.focus()
      }
      if (event.key === 'Escape') {
        setDialogOpen(false)
        setNotificationsOpen(false)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  async function authenticate(mode, credentials) {
    const result = await apiRequest(`/auth/${mode === 'register' ? 'register' : 'login'}`, {
      method: 'POST',
      body: credentials,
      token: null,
    })
    setAccessToken(result.access_token)
    setAuthToken(result.access_token)
    setCurrentUser(result.user)
    setAuthStatus('authenticated')
    setAuthError('')
  }

  function signOut() {
    clearAccessToken()
    setAuthToken(null)
    setAuthStatus('signed-out')
    setCurrentUser(null)
    setDataReady(false)
    setRepositoryList([])
    setReviewHistory([])
    setSelectedReviewId(null)
    setSummary({
      repositories: 0,
      open_pull_requests: 0,
      reviews_completed: 0,
      findings: 0,
      average_score: 0,
    })
    setActive('Overview')
    setToast('')
  }

  async function connectRepository(path) {
    const [owner, name] = path.split('/')
    const repository = await apiRequest('/repositories', {
      method: 'POST',
      body: { owner, name },
    })
    setRepositoryList((items) => [repository, ...items])
    setDialogOpen(false)
    notify(`${repository.full_name} connected.`)
  }

  async function removeRepository(repository) {
    try {
      await apiRequest(`/repositories/${repository.id}`, { method: 'DELETE' })
      setRepositoryList((items) => items.filter((item) => item.id !== repository.id))
      setReviewHistory((items) => items.filter((review) => review.repository_id !== repository.id))
      notify(`${repository.full_name} removed from this workspace.`)
    } catch (error) {
      notify(error.message)
    }
  }

  async function saveSettings() {
    try {
      const saved = await apiRequest('/settings', {
        method: 'PUT',
        body: {
          workspace_name: settings.workspaceName,
          review_model: settings.reviewModel,
          minimum_severity: settings.severity,
          notification_email: settings.email,
          auto_review: settings.autoReview,
        },
      })
      const nextSettings = {
        workspaceName: saved.workspace_name,
        reviewModel: saved.review_model,
        severity: saved.minimum_severity,
        email: saved.notification_email,
        autoReview: saved.auto_review,
      }
      setSettings(nextSettings)
      setSavedSettings(nextSettings)
      notify('Workspace settings saved.')
    } catch (error) {
      notify(error.message)
    }
  }

  function saveReview(review) {
    setReviewHistory((items) => [review, ...items.filter((item) => item.id !== review.id)])
    setSelectedReviewId(review.id)
    apiRequest('/dashboard/summary')
      .then(setSummary)
      .catch((error) => notify(error.message))
  }

  const titles = {
    Overview: ['Overview', 'Monitor your code review activity'],
    Repositories: ['Repositories', 'Manage your connected repositories'],
    'Code Reviews': ['Code Reviews', 'Review pull requests with AI'],
    Analytics: ['Analytics', 'Track quality and engineering trends'],
    Settings: ['Settings', 'Manage workspace preferences'],
  }
  const [title, subtitle] = titles[active]

  if (authStatus === 'checking' || (authStatus === 'authenticated' && !dataReady)) {
    return <main className="auth-page"><p className="auth-intro">Checking your session…</p></main>
  }
  if (authStatus !== 'authenticated') {
    return <AuthScreen key={authError} onAuthenticate={authenticate} initialError={authError} />
  }

  return (
    <div className="app-shell">
      <Sidebar active={active} setActive={setActive} onLogout={signOut} user={currentUser} />
      <main className="main-content">
        <Header search={search} setSearch={setSearch} title={title} subtitle={subtitle} notificationsOpen={notificationsOpen} onToggleNotifications={() => setNotificationsOpen((open) => !open)} />
        <div className="content">
          {active === 'Overview' && <Overview search={search} setActive={setActive} onSelectReview={setSelectedReviewId} summary={summary} reviewHistory={reviewHistory} repositoryList={repositoryList} onConnect={() => setDialogOpen(true)} onRemoveRepository={removeRepository} notify={notify} />}
          {active === 'Repositories' && <Repositories search={search} repositoryList={repositoryList} reviewHistory={reviewHistory} onConnect={() => setDialogOpen(true)} onRemoveRepository={removeRepository} />}
          {active === 'Code Reviews' && <CodeReviews search={search} repositories={repositoryList} reviews={reviewHistory} onReviewCreated={saveReview} onNotify={notify} selectedReviewId={selectedReviewId} onSelectReview={setSelectedReviewId} />}
          {active === 'Analytics' && <Analytics reviewHistory={reviewHistory} />}
          {active === 'Settings' && <Settings settings={settings} setSettings={setSettings} savedSettings={savedSettings} onSave={saveSettings} notify={notify} onLogout={signOut} />}
        </div>
      </main>
      {dialogOpen && <ConnectRepositoryDialog onClose={() => setDialogOpen(false)} onConnect={connectRepository} />}
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}

export default App
