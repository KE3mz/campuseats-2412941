import { Suspense } from 'react'
import { Loading } from '../components/Status.jsx'
import { Outlet } from 'react-router'
import Header from '../components/Header'
import Footer from '../components/Footer'

export default function Layout() {
  return (
  <>
    <Header />
    <main className="container">
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    </main>
    <Footer />
  </>
  )
}