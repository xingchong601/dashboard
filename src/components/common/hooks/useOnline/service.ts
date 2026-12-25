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

import { DevtronHealthResponse } from './types'

export const checkDevtronHealth = async (signal: AbortSignal): Promise<boolean> => {
    const response = await fetch('/health', {
        signal,
        mode: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
    })
    if (!response.ok) return false

    // A proxy can serve the dashboard HTML with status 200 when the API is unreachable.
    const health: DevtronHealthResponse = await response.json()
    return health?.code === 200 && health.result === 'OK'
}
