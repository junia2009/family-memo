import { useState, useEffect } from 'react'
import { auth, db, googleProvider } from './firebase'
import { signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { disablePush } from './push'
import Login from './components/Login'
import UserSelect from './components/UserSelect'
import MemoList from './components/MemoList'

// 廃止したパスコードログインが端末に残した値（起動時に掃除する）
const LEGACY_KEYS = ['memo_app_logged_in', 'memo_user_name']

// 許可リスト（allowedUsers/{メールアドレス}）に登録されているか。
// 実際のアクセス制限はセキュリティルールが行い、ここは画面の出し分け用。
const checkAllowed = async (user) => {
  if (!user.email) return false
  try {
    const snap = await getDoc(doc(db, 'allowedUsers', user.email))
    return snap.exists()
  } catch (err) {
    if (err.code === 'permission-denied') return false
    throw err // 通信エラーなどは「未許可」と区別する
  }
}

function App() {
  const [status, setStatus] = useState('loading') // 'loading' | 'login' | 'error' | 'ready'
  const [userName, setUserName] = useState(null)
  const [loginMessage, setLoginMessage] = useState('')

  useEffect(() => {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserName(null)
        setStatus('login')
        return
      }

      // 確認中にログアウトや切り替えが起きたら、古い結果は捨てる
      const isStale = () => auth.currentUser?.uid !== user.uid
      setStatus('loading')

      try {
        if (user.isAnonymous) {
          setLoginMessage('パスコードログインは廃止しました。Googleでログインしてください')
          await signOut(auth)
          return
        }

        const allowed = await checkAllowed(user)
        if (isStale()) return
        if (!allowed) {
          setLoginMessage(`${user.email || 'このアカウント'} は利用を許可されていません`)
          await signOut(auth)
          return
        }

        const snap = await getDoc(doc(db, 'userProfiles', user.uid))
        if (isStale()) return
        setUserName(snap.exists() ? snap.data().userName : null)
        setStatus('ready')
      } catch {
        if (!isStale()) setStatus('error')
      }
    })
    return () => unsubscribe()
  }, [])

  // Googleログイン
  const handleGoogleLogin = async () => {
    setLoginMessage('')
    await signInWithPopup(auth, googleProvider)
    // onAuthStateChanged が状態を更新する
  }

  // あや/りょう選択
  const handleSelectUser = async (name) => {
    await setDoc(doc(db, 'userProfiles', auth.currentUser.uid), { userName: name })
    setUserName(name)
  }

  const handleLogout = async () => {
    await disablePush()
    await signOut(auth)
  }

  if (status === 'loading') {
    return <div className="global-loading"></div>
  }

  if (status === 'error') {
    return (
      <div className="global-error">
        <p>接続に失敗しました。通信環境を確認してください。</p>
        <button type="button" onClick={() => window.location.reload()}>再読み込み</button>
      </div>
    )
  }

  if (status === 'login') {
    return <Login onGoogleLogin={handleGoogleLogin} message={loginMessage} />
  }
  if (!userName) return <UserSelect onSelect={handleSelectUser} />

  return <MemoList userName={userName} onLogout={handleLogout} />
}

export default App
