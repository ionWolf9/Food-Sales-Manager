import { useState, useCallback } from 'react'
import Login from './screens/Login'
import Dashboard from './screens/Dashboard'
import Suppliers from './screens/Suppliers'
import Clients from './screens/Clients'
import Products from './screens/Products'
import Orders from './screens/Orders'
import History from './screens/History'

const SCREENS = {
  login:     Login,
  dashboard: Dashboard,
  suppliers: Suppliers,
  clients:   Clients,
  products:  Products,
  orders:    Orders,
  history:   History,
}

export default function App() {
  const [history, setHistory] = useState([{ screen: 'login', params: {} }])
  const current = history[history.length - 1]

  const navigate = useCallback((to, params = {}) => {
    if (to === -1) {
      setHistory(prev => prev.length > 1 ? prev.slice(0, -1) : prev)
    } else if (to === 'dashboard') {
      setHistory([{ screen: 'dashboard', params: {} }])
    } else {
      setHistory(prev => [...prev, { screen: to, params }])
    }
  }, [])

  const Screen = SCREENS[current.screen] || Dashboard

  return (
    <div style={{ height: '100vh', overflow: 'hidden' }}>
      <Screen navigate={navigate} initialParams={current.params} />
    </div>
  )
}