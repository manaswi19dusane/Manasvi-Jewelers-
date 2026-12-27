import { CatalogueProvider } from './hooks/useCatalogue'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App'
import { MotionConfig } from 'motion/react'
import './styles.css'
import './exhibition.css'

import { lightweight } from './performance'
import './vault.css'
import './details.css'

if (lightweight) document.documentElement.dataset.motion = 'static'
const router = createBrowserRouter([{path: '*', element: <CatalogueProvider><App /></CatalogueProvider>}])

createRoot(document.getElementById('root')!).render(
  <StrictMode><MotionConfig reducedMotion={lightweight ? 'always' : 'user'}><RouterProvider router={router} /></MotionConfig></StrictMode>,
)
