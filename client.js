/**
 * dsh-github-manager — GitHub 授权设置页
 * ============================================================================
 * 在 DSH 设置里加一个「GitHub 授权」分区：查看连接状态、填写 / 更换 / 清除
 * GitHub 授权码（Personal access token）。页面只做展示与调用，token 的校验、
 * 保存、清除都在 host 侧（index.js 的 /dsh-github-manager/auth 路由），与
 * github_auth 工具共用同一份凭据，所以这里不直接碰 credential store。
 *
 * 纯浏览器脚本：没有构建步骤，不 import 任何 @deepseek-ai/* 客户端包，
 * React 通过模块加载器提供的 require('react') 取宿主那一份。
 */
window.__ModuleLoader__.load({
  id: 'dsh-github-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-github-manager'
    const SECTION_ID = 'dsh-github-manager'
    // 通过 document.baseURI 解析，避免 DSH 挂在反向代理子路径下时
    // 根绝对路径丢掉挂载前缀（与 dshmarket 的处理方式一致）。
    function authUrl() {
      const relative = 'dsh-github-manager/auth'
      if (typeof document === 'undefined' || !document.baseURI) return `/${relative}`
      const url = new URL(relative, document.baseURI)
      return `${url.pathname}${url.search}`
    }

    const zh = {
      nav: 'GitHub 授权',
      pageTitle: 'GitHub 授权',
      intro:
        '连接 GitHub 后，对话里的 github_* 工具就能读取和管理你的仓库。授权码（Personal access token）只保存在这台机器的 DSH 凭据库中，不会写进配置文件，也不会再显示在页面上。',
      connectionTitle: '连接状态',
      statusLoading: '正在检查连接…',
      statusCheckFailed: '无法检查连接状态',
      statusUnconfigured: '未连接 GitHub',
      statusUnconfiguredHint: '填写下方的授权码即可开始使用。',
      statusConnected: '已连接 @{0}',
      statusInvalid: '授权码无法通过 GitHub 校验',
      statusSourceStore: '已保存到 DSH 凭据库，重启后仍然有效',
      statusSourceSessionOnly: '仅本次运行有效：宿主没有可用的凭据库，DSH 重启后需要重新授权',
      statusSourceEnv: '来自环境变量 GITHUB_TOKEN / GH_TOKEN，设置页无法清除它',
      statusRateLimit: 'API 额度：{0}/{1}',
      statusScopes: 'scopes：{0}',
      refresh: '重新检查',
      refreshing: '检查中…',
      tokenLabel: 'GitHub 授权码（Personal access token）',
      tokenHint: '粘贴 GitHub 的 Personal access token（通常以 ghp_、gho_ 或 github_pat_ 开头）。保存前会先向 GitHub 校验，校验失败不会保存。',
      tokenPlaceholder: '粘贴授权码…',
      show: '显示',
      hide: '隐藏',
      save: '保存并连接',
      saving: '正在校验…',
      disconnect: '断开连接',
      clearing: '正在清除…',
      tokenRequired: '请先填写授权码。',
      tokenFormat: '这串字符看起来不是 GitHub 授权码，请检查是否复制完整。',
      tokenRejected: 'GitHub 拒绝了这串授权码：它无效或已过期。',
      tokenForbidden: 'GitHub 拒绝校验这串授权码（权限或限流原因）。',
      rateLimit: 'GitHub API 额度已用尽，请稍后再试。',
      githubUnreachable: '这台机器连不上 GitHub，请检查网络或代理后重试。',
      githubTimeout: '连接 GitHub 超时，请稍后重试。',
      verifyFailed: '向 GitHub 校验授权码失败：{0}',
      saved: '授权码已校验并保存。',
      savedSessionOnly: '授权码已校验，但宿主没有可用的凭据库：仅在本次 DSH 运行期间有效。',
      cleared: '已断开 GitHub 并清除保存的授权码。',
      clearedEnv: '已清除设置页保存的授权码；环境变量中的 token 仍在使用。',
      howToTitle: '如何获取授权码',
      howToFineGrained:
        '推荐 Fine-grained token：在 GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens 新建，仓库权限至少需要 Contents（读写）、Metadata（只读）、Pull requests（读写）、Issues（读写）；创建或删除仓库还需要 Administration（读写）。',
      howToClassic: '也可以使用 Classic token（勾选 repo，工作流相关再勾 workflow），但它的权限范围更大。',
      openGithub: '打开 GitHub 授权码设置',
      envHint: '若要用设置页更换环境变量里的 token，保存一个新的授权码即可覆盖它。',
      routeUnavailable: '无法访问插件接口：请确认插件已启用，然后重启 DSH 再试。',
      unknownError: '操作失败，请稍后重试。',
    }

    const en = {
      nav: 'GitHub access',
      pageTitle: 'GitHub access',
      intro:
        "Connect GitHub so the github_* tools in chat can read and manage your repositories. The access token is stored only in this machine's DSH credential store, never in config files, and is never shown again after saving.",
      connectionTitle: 'Connection',
      statusLoading: 'Checking connection…',
      statusCheckFailed: 'Could not check the connection',
      statusUnconfigured: 'GitHub is not connected',
      statusUnconfiguredHint: 'Paste an access token below to get started.',
      statusConnected: 'Connected as @{0}',
      statusInvalid: 'The token could not be verified with GitHub',
      statusSourceStore: 'Stored in the DSH credential store; survives restarts',
      statusSourceSessionOnly: 'Valid for this DSH run only: the host has no credential store, so you will need to authorize again after a restart',
      statusSourceEnv: 'Provided by the GITHUB_TOKEN / GH_TOKEN environment variable; it cannot be cleared here',
      statusRateLimit: 'API quota: {0}/{1}',
      statusScopes: 'Scopes: {0}',
      refresh: 'Check again',
      refreshing: 'Checking…',
      tokenLabel: 'GitHub access token (Personal access token)',
      tokenHint:
        'Paste a GitHub Personal access token (usually starting with ghp_, gho_, or github_pat_). It is verified with GitHub before saving; an invalid token is never stored.',
      tokenPlaceholder: 'Paste access token…',
      show: 'Show',
      hide: 'Hide',
      save: 'Save and connect',
      saving: 'Verifying…',
      disconnect: 'Disconnect',
      clearing: 'Clearing…',
      tokenRequired: 'Enter an access token first.',
      tokenFormat: 'That does not look like a GitHub access token. Check that the whole value was copied.',
      tokenRejected: 'GitHub rejected this token: it is invalid or expired.',
      tokenForbidden: 'GitHub refused to verify this token (permission or rate limit).',
      rateLimit: 'GitHub API rate limit reached. Try again later.',
      githubUnreachable: 'This machine cannot reach GitHub. Check the network or proxy and try again.',
      githubTimeout: 'Connecting to GitHub timed out. Try again later.',
      verifyFailed: 'Verifying the token with GitHub failed: {0}',
      saved: 'Token verified and saved.',
      savedSessionOnly: 'Token verified, but the host has no available credential store: it is valid for this DSH run only.',
      cleared: 'Disconnected from GitHub and cleared the saved token.',
      clearedEnv: 'Cleared the token saved from this page; the environment token is still in use.',
      howToTitle: 'How to get a token',
      howToFineGrained:
        'Recommended: create a Fine-grained token under GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens. Repository permissions: Contents (read/write), Metadata (read), Pull requests (read/write), Issues (read/write); creating or deleting repositories also needs Administration (read/write).',
      howToClassic: 'A Classic token with repo (and workflow if needed) also works, but grants broader access.',
      openGithub: 'Open GitHub token settings',
      envHint: 'To replace an environment token from this page, simply save a new token; it takes priority.',
      routeUnavailable: 'The plugin endpoint is not responding. Make sure the plugin is active, then restart DSH and try again.',
      unknownError: 'Something went wrong. Try again.',
    }

    const ERROR_KEYS = {
      'token-required': 'tokenRequired',
      'token-format': 'tokenFormat',
      'token-rejected': 'tokenRejected',
      'token-forbidden': 'tokenForbidden',
      'rate-limit': 'rateLimit',
      'github-unreachable': 'githubUnreachable',
      'github-timeout': 'githubTimeout',
      'route-unavailable': 'routeUnavailable',
    }

    function formatError(error, t, fallbackKey) {
      if (!error) return t(fallbackKey)
      if (error.code === 'github-verify-failed') {
        const detail = error.detail || ''
        return detail ? t('verifyFailed', { 0: detail }) : t(fallbackKey)
      }
      const key = ERROR_KEYS[error.code]
      if (!key) return t(fallbackKey)
      const base = t(key)
      return error.code === 'token-forbidden' && error.detail ? `${base}（${error.detail}）` : base
    }

    function storageText(storage, t) {
      if (storage === 'credential-store') return t('statusSourceStore')
      if (storage === 'session-only') return t('statusSourceSessionOnly')
      if (storage === 'environment') return t('statusSourceEnv')
      return ''
    }

    async function authRequest(method, body) {
      let response
      try {
        response = await fetch(authUrl(), {
          method,
          credentials: 'same-origin',
          cache: 'no-store',
          headers: body === undefined ? undefined : { 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        })
      } catch {
        throw Object.assign(new Error('route-unavailable'), { code: 'route-unavailable' })
      }
      let text = ''
      try {
        text = await response.text()
      } catch {
        /* 按非 JSON 响应处理 */
      }
      let payload = null
      try {
        payload = text ? JSON.parse(text) : null
      } catch {
        payload = null
      }
      if (!payload || typeof payload !== 'object') {
        throw Object.assign(new Error('route-unavailable'), { code: 'route-unavailable', status: response.status })
      }
      if (!response.ok || payload.ok !== true) {
        const info = payload.error && typeof payload.error === 'object' ? payload.error : {}
        throw Object.assign(new Error('request failed'), {
          code: typeof info.code === 'string' ? info.code : 'unknown',
          detail: typeof info.detail === 'string' ? info.detail : '',
          status: response.status,
        })
      }
      return payload
    }

    function GithubMark(props) {
      const size = (props && props.size) || 16
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M7 7v10M7 12c3.2 0 6-1 8-3', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('circle', { cx: 7, cy: 5, r: 2.2, fill: 'currentColor' }),
        h('circle', { cx: 7, cy: 19, r: 2.2, fill: 'currentColor' }),
        h('circle', { cx: 17, cy: 7, r: 2.2, fill: 'currentColor' }),
      )
    }

    function SettingsIcon(props) {
      const owner = props && props.owner
      const size = (props && props.size) || (owner && owner.size) || 16
      return h(GithubMark, { size })
    }

    function GithubAuthSection(props) {
      const { t, subscribeLocale, localeSnapshot } = props
      React.useSyncExternalStore(subscribeLocale, localeSnapshot, localeSnapshot)

      const [status, setStatus] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [statusError, setStatusError] = React.useState(null)
      const [token, setToken] = React.useState('')
      const [reveal, setReveal] = React.useState(false)
      const [busy, setBusy] = React.useState('')
      const [notice, setNotice] = React.useState(null)
      const requestRef = React.useRef(0)
      const inputId = React.useId()
      const hintId = React.useId()
      const sectionTitleId = React.useId()

      const loadStatus = React.useCallback(async () => {
        const id = ++requestRef.current
        setLoading(true)
        setStatusError(null)
        try {
          const payload = await authRequest('GET')
          if (id !== requestRef.current) return
          setStatus(payload.status || null)
        } catch (error) {
          if (id !== requestRef.current) return
          setStatus(null)
          setStatusError(error)
        } finally {
          if (id === requestRef.current) setLoading(false)
        }
      }, [])

      React.useEffect(() => {
        loadStatus()
        return () => {
          requestRef.current += 1
        }
      }, [loadStatus])

      const refresh = () => {
        if (busy || loading) return
        setNotice(null)
        loadStatus()
      }

      const save = async (event) => {
        event.preventDefault()
        if (busy || loading) return
        const value = token.trim()
        if (!value) {
          setNotice({ tone: 'error', text: t('tokenRequired') })
          return
        }
        setBusy('save')
        setNotice(null)
        try {
          const payload = await authRequest('POST', { token: value })
          const next = payload.status || null
          setStatus(next)
          setStatusError(null)
          setToken('')
          setReveal(false)
          setNotice({
            tone: 'ok',
            text: next && next.storage === 'session-only' ? t('savedSessionOnly') : t('saved'),
          })
        } catch (error) {
          setNotice({ tone: 'error', text: formatError(error, t, 'unknownError') })
        } finally {
          setBusy('')
        }
      }

      const clear = async () => {
        if (busy) return
        setBusy('clear')
        setNotice(null)
        try {
          const payload = await authRequest('DELETE')
          const next = payload.status || null
          setStatus(next)
          setStatusError(null)
          const envStill = Boolean(next && next.configured && next.storage === 'environment')
          setNotice({ tone: 'ok', text: envStill ? t('clearedEnv') : t('cleared') })
        } catch (error) {
          setNotice({ tone: 'error', text: formatError(error, t, 'unknownError') })
        } finally {
          setBusy('')
        }
      }

      const configured = Boolean(status && status.configured)
      const connected = Boolean(configured && status.valid)
      const isEnv = Boolean(configured && status.storage === 'environment')
      const canDisconnect = configured && !isEnv
      const refreshDisabled = Boolean(busy) || loading

      let headline
      let tone = 'idle'
      const details = []
      if (loading && !status) {
        headline = t('statusLoading')
        tone = 'loading'
      } else if (statusError) {
        headline = t('statusCheckFailed')
        tone = 'error'
        details.push(formatError(statusError, t, 'unknownError'))
      } else if (!configured) {
        headline = t('statusUnconfigured')
        details.push(t('statusUnconfiguredHint'))
      } else if (connected) {
        headline = t('statusConnected', { 0: status.login || '?' })
        tone = 'ok'
        if (status.name) details.push(status.name)
        if (status.rateLimit && status.rateLimit.remaining && status.rateLimit.limit) {
          details.push(t('statusRateLimit', { 0: status.rateLimit.remaining, 1: status.rateLimit.limit }))
        }
        if (status.scopes) details.push(t('statusScopes', { 0: status.scopes }))
        details.push(storageText(status.storage, t))
      } else {
        headline = t('statusInvalid')
        tone = 'error'
        details.push(formatError(status.error, t, 'tokenRejected'))
        details.push(storageText(status.storage, t))
      }

      const dotClass =
        'gho-dot' +
        (tone === 'ok' ? ' gho-dot-ok' : tone === 'error' ? ' gho-dot-error' : tone === 'loading' ? ' gho-dot-loading' : '')

      const statusBlock = h(
        'div',
        { className: 'gho-block' },
        h(
          'div',
          { className: 'gho-status-row' },
          h(
            'div',
            { className: 'gho-status-main' },
            h('span', { className: dotClass, 'aria-hidden': 'true' }),
            h(
              'div',
              { className: 'gho-status-text' },
              h('div', { className: 'gho-status-title' }, headline),
              details
                .filter(Boolean)
                .map((line, index) => h('p', { key: index, className: 'gho-hint' }, line)),
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'gho-btn gho-btn-secondary',
              onClick: refresh,
              disabled: refreshDisabled,
            },
            loading ? t('refreshing') : t('refresh'),
          ),
        ),
      )

      const formBlock = h(
        'div',
        { className: 'gho-block' },
        h(
          'form',
          { className: 'gho-form', onSubmit: save, noValidate: true },
          h('label', { className: 'gho-label', htmlFor: inputId }, t('tokenLabel')),
          h('p', { className: 'gho-hint', id: hintId }, t('tokenHint')),
          h(
            'div',
            { className: 'gho-input-row' },
            h('input', {
              id: inputId,
              className: 'gho-input',
              name: 'github-token',
              type: reveal ? 'text' : 'password',
              value: token,
              onChange: (event) => setToken(event.target.value),
              placeholder: t('tokenPlaceholder'),
              autoComplete: 'off',
              autoCapitalize: 'off',
              autoCorrect: 'off',
              spellCheck: false,
              'aria-describedby': hintId,
              disabled: Boolean(busy),
            }),
            h(
              'button',
              {
                type: 'button',
                className: 'gho-btn gho-btn-secondary',
                onClick: () => setReveal((value) => !value),
                disabled: Boolean(busy),
              },
              reveal ? t('hide') : t('show'),
            ),
          ),
          h(
            'div',
            { className: 'gho-actions' },
            h(
              'button',
              {
                type: 'submit',
                className: 'gho-btn gho-btn-primary',
                disabled: Boolean(busy) || loading || !token.trim(),
              },
              busy === 'save' ? t('saving') : t('save'),
            ),
            canDisconnect
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'gho-btn gho-btn-danger',
                    onClick: clear,
                    disabled: Boolean(busy),
                  },
                  busy === 'clear' ? t('clearing') : t('disconnect'),
                )
              : null,
          ),
          notice
            ? h(
                'p',
                {
                  className: `gho-message ${notice.tone === 'error' ? 'gho-message-error' : 'gho-message-ok'}`,
                  role: notice.tone === 'error' ? 'alert' : 'status',
                },
                notice.text,
              )
            : null,
        ),
      )

      const helpBlock = h(
        'div',
        { className: 'gho-block gho-help' },
        h('p', { className: 'gho-help-title' }, t('howToTitle')),
        h(
          'ol',
          { className: 'gho-list' },
          h(
            'li',
            null,
            h(
              'a',
              {
                className: 'gho-link',
                href: 'https://github.com/settings/personal-access-tokens/new',
                target: '_blank',
                rel: 'noreferrer noopener',
              },
              t('openGithub'),
            ),
          ),
          h('li', null, t('howToFineGrained')),
          h('li', null, t('howToClassic')),
        ),
        h('p', { className: 'gho-hint' }, t('envHint')),
      )

      return h(
        'div',
        { className: 'gho-page' },
        h('style', null, STYLES),
        h(
          'div',
          null,
          h('h2', { className: 'gho-title' }, t('pageTitle')),
          h('p', { className: 'gho-intro' }, t('intro')),
        ),
        h(
          'section',
          { className: 'gho-group', 'aria-labelledby': sectionTitleId },
          h('h3', { id: sectionTitleId, className: 'gho-group-title' }, t('connectionTitle')),
          h('div', { className: 'gho-card' }, statusBlock, formBlock, helpBlock),
        ),
      )
    }

    const STYLES = `
.gho-page { display: flex; flex-direction: column; gap: 20px; width: 100%; min-width: 0; padding: 8px 0; color: var(--dsw-alias-label-primary, #1f2328); }
.gho-title { margin: 0; font-size: 18px; line-height: 28px; font-weight: 500; }
.gho-intro { margin: 8px 0 0; color: var(--dsw-alias-label-secondary, #59636e); font-size: 13px; line-height: 20px; }
.gho-group { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.gho-group-title { margin: 0; font-size: 13px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary, #1f2328); }
.gho-card { min-width: 0; padding: 0 16px; border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4, rgba(127,127,127,.28))); border-radius: var(--dsw-radius-xl, 20px); background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, transparent)); }
.gho-block { min-width: 0; padding: 14px 0; }
.gho-block + .gho-block { border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(127,127,127,.22)); }
.gho-status-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; min-width: 0; }
.gho-status-main { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
.gho-dot { flex: none; width: 8px; height: 8px; margin-top: 6px; border-radius: 999px; background: var(--dsw-alias-label-tertiary, #8b93a1); }
.gho-dot-ok { background: var(--dsw-alias-state-success-primary, #16a34a); }
.gho-dot-error { background: var(--dsw-alias-state-error-primary, #dc2626); }
.gho-dot-loading { background: var(--dsw-alias-state-business-primary, #4f6ef7); animation: gho-pulse 1.2s ease-in-out infinite; }
@keyframes gho-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .gho-dot-loading { animation: none; } }
.gho-status-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.gho-status-title { font-size: 13px; line-height: 20px; font-weight: 500; overflow-wrap: anywhere; }
.gho-hint { margin: 0; color: var(--dsw-alias-label-secondary, #59636e); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.gho-form { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.gho-label { display: block; font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary, #1f2328); }
.gho-input-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.gho-input { flex: 1; min-width: 0; height: 34px; box-sizing: border-box; padding: 0 10px; font: inherit; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-primary, #1f2328); background: var(--dsw-alias-bg-layer-1, transparent); border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.32)); border-radius: 8px; outline: none; }
.gho-input::placeholder { color: var(--dsw-alias-label-tertiary, #8b93a1); }
.gho-input:focus-visible { border-color: var(--dsw-alias-state-business-primary, #4f6ef7); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4f6ef7) 24%, transparent); }
.gho-input:disabled { opacity: .55; }
.gho-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 2px; }
.gho-btn { display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px; font: inherit; font-size: 13px; line-height: 20px; font-weight: 500; white-space: nowrap; border-radius: 8px; border: 1px solid transparent; cursor: pointer; transition: background-color .12s ease, border-color .12s ease, color .12s ease, opacity .12s ease; }
.gho-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4f6ef7); outline-offset: 2px; }
.gho-btn:disabled { opacity: .45; cursor: default; }
.gho-btn-primary { color: var(--dsw-alias-label-primary-foreground, #fff); background: var(--dsw-alias-brand-primary, #4f6ef7); border-color: transparent; }
.gho-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 88%, #000); }
.gho-btn-secondary { color: var(--dsw-alias-label-primary, #1f2328); background: transparent; border-color: var(--dsw-alias-border-l3, rgba(127,127,127,.36)); }
.gho-btn-secondary:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1)); }
.gho-btn-danger { color: var(--dsw-alias-state-error-primary, #dc2626); background: transparent; border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 35%, transparent); }
.gho-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 8%, transparent); }
.gho-message { margin: 2px 0 0; font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.gho-message-ok { color: var(--dsw-alias-state-success-primary, #16a34a); }
.gho-message-error { color: var(--dsw-alias-state-error-primary, #dc2626); }
.gho-help { display: flex; flex-direction: column; gap: 6px; }
.gho-help-title { margin: 0; font-size: 12px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-secondary, #59636e); }
.gho-list { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; color: var(--dsw-alias-label-secondary, #59636e); font-size: 12px; line-height: 18px; }
.gho-link { color: var(--dsw-alias-link, var(--dsw-alias-brand-primary, #4f6ef7)); text-decoration: none; }
.gho-link:hover { text-decoration: underline; }
.gho-link:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4f6ef7); outline-offset: 2px; border-radius: 3px; }
@media (max-width: 520px) { .gho-status-row { flex-direction: column; } }
`

    return {
      name: 'dsh-github-manager',
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-github-manager: dictionaries')
        const t = ctx.locale.bind(NS)

        const subscribeLocale = (listener) => {
          if (typeof ctx.on !== 'function') return () => {}
          const dispose = ctx.on('locale/change', listener)
          return typeof dispose === 'function' ? dispose : () => {}
        }
        const localeSnapshot = () => {
          try {
            const current = typeof ctx.locale.getLocale === 'function' ? ctx.locale.getLocale() : null
            return current && typeof current.active === 'string' ? current.active : ''
          } catch {
            return ''
          }
        }
        const deps = { t, subscribeLocale, localeSnapshot }

        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            {
              name: 'settings.section.icon',
              id: SECTION_ID,
            },
            SettingsIcon,
          ),
        )

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: SECTION_ID,
              order: 45,
              label: () => t('nav'),
              locale: NS,
              inject: () => deps,
            },
            GithubAuthSection,
          ),
        )
      },
    }
  },
})
