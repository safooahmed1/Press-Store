import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRegisterFeatureAction } from '../../app/feature-actions.js'
import { ApiError } from '../../shared/api/http-client.js'
import { cartApi, cartQueryKey } from './cart-api.js'

const maxId = 18446744073709551615n

export async function addToCart(api, payload) {
  const { variantId, quantity } = payload ?? {}
  if (typeof variantId !== 'string' || !/^[1-9][0-9]{0,19}$/.test(variantId)
    || BigInt(variantId) > maxId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new ApiError({ code: 'VALIDATION_FAILED', status: 422, message: 'Choose an available option and a quantity from 1 to 99.' })
  }

  // The cart session and version come from the server, even on the first add.
  const { version } = await api.read()
  return api.add(variantId, quantity, version)
}

export function CartActionRegistration({ api = cartApi }) {
  const queryClient = useQueryClient()
  const handler = useCallback(async (payload) => {
    try {
      return await addToCart(api, payload)
    } finally {
      await queryClient.invalidateQueries({ queryKey: cartQueryKey })
    }
  }, [api, queryClient])
  useRegisterFeatureAction('catalog-add-to-cart', handler)
  return null
}
