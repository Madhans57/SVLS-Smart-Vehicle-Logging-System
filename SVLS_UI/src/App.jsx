import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import ForensicDashboard from './ForensicDashboard'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <ForensicDashboard/>
    </>
  )
}

export default App
