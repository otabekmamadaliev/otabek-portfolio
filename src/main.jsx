import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/sofia-sans/index.css'
import '@fontsource-variable/sofia-sans-extra-condensed/index.css'
import './styles/base.css'
import './styles/header.css'
import './styles/hero.css'
import './styles/cure.css'
import './styles/race.css'
import './styles/work.css'
import './styles/rest.css'
import App from './App.jsx'
import { CopyProvider, loadFirstCopy } from './copy/copy.jsx'

const wait = (ms) => new Promise((done) => setTimeout(done, ms))

loadFirstCopy().then(async (first) => {
  // The title is the first thing anyone sees: give its typeface a moment, so it never swaps.
  const title = document.fonts.load('900 100px "Sofia Sans Extra Condensed Variable"', first.copy.hero.title.join(''))
  await Promise.race([title.catch(() => {}), wait(900)])
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <CopyProvider first={first}>
        <App />
      </CopyProvider>
    </StrictMode>,
  )
})
