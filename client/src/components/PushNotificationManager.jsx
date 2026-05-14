import { useEffect } from 'react'
import { useAuthStore } from '../store/useAuthStore.js'
import api from '../lib/api.js'

const PushNotificationManager = () => {
    const { authUser } = useAuthStore()

    useEffect(() => {
        if (!authUser) return

        const subscribePush = async () => {
            try {
                if (Notification.permission === 'default') {
                    await Notification.requestPermission()
                }
                if (Notification.permission !== 'granted') return

                const registration = await navigator.serviceWorker.ready
                const existing = await registration.pushManager.getSubscription()
                if (existing) return

                const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY
                if (!vapidPublicKey) return

                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: vapidPublicKey,
                })

                await api.post('/auth/subscribe', subscription)
            } catch {
                // silently fail - push notifications are optional
            }
        }

        subscribePush()
    }, [authUser])

    return null
}

export default PushNotificationManager
