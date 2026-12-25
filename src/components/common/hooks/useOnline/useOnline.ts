/*
 * Copyright (c) 2024. Devtron Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useEffect, useRef, useState } from 'react'

import { noop, useMainContext } from '@devtron-labs/devtron-fe-common-lib'

import { INTERNET_CONNECTIVITY_INTERVAL } from '../constants'
import { checkDevtronHealth } from './service'

const RETRY_INTERVAL = 5000
const REQUEST_TIMEOUT = 5000

export const useOnline = ({ onOnline = noop }: { onOnline?: () => void }) => {
    const { isAirgapped } = useMainContext()
    const disabled = isAirgapped || window._env_?.FEATURE_INTERNET_CONNECTIVITY_ENABLE
    const [isOnline, setIsOnline] = useState(true)
    const retryRef = useRef<() => void>(noop)

    useEffect(() => {
        if (disabled) {
            setIsOnline(true)
            return noop
        }

        let failures = 0
        let timer: ReturnType<typeof setTimeout>
        let current: AbortController | null = null

        // A network change is a hint. Local Devtron can still be reachable without Internet.
        const retry = () => {
            clearTimeout(timer)
            current?.abort()
            const request = new AbortController()
            current = request
            const timeout = setTimeout(() => request.abort(), REQUEST_TIMEOUT)
            const finish = (healthy: boolean) => {
                clearTimeout(timeout)
                // Ignore superseded requests, including those cancelled on unmount.
                if (request !== current) return
                current = null
                const wasOffline = failures >= 2
                failures = healthy ? 0 : failures + 1
                setIsOnline(failures < 2)
                if (healthy && wasOffline) onOnline()
                timer = setTimeout(retry, healthy ? INTERNET_CONNECTIVITY_INTERVAL : RETRY_INTERVAL)
            }

            checkDevtronHealth(request.signal).then(finish, () => finish(false))
        }

        retryRef.current = retry
        window.addEventListener('online', retry)
        window.addEventListener('offline', retry)
        retry()

        return () => {
            clearTimeout(timer)
            current?.abort()
            current = null
            retryRef.current = noop
            window.removeEventListener('online', retry)
            window.removeEventListener('offline', retry)
        }
    }, [disabled, onOnline])

    return { isOnline, retry: () => retryRef.current() }
}
