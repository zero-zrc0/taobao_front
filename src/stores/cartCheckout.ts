import { defineStore } from 'pinia'

const checkoutStorageKey = 'checkoutSelectedProducts'

// 选中商品的类型定义
interface SelectedProduct {
  productId: number
  skuId: number
  quantity: number
  price: number
  productname: string
  skuname: string
  image?: string
}

interface CartCheckoutState {
  selectedProducts: SelectedProduct[]
}

const getStoredSelectedProducts = (): SelectedProduct[] => {
  try {
    const storedProducts = sessionStorage.getItem(checkoutStorageKey)
    const products = storedProducts ? JSON.parse(storedProducts) : []
    return Array.isArray(products) ? products : []
  } catch {
    return []
  }
}

const persistSelectedProducts = (products: SelectedProduct[]) => {
  try {
    sessionStorage.setItem(checkoutStorageKey, JSON.stringify(products))
  } catch {
    // Memory state remains available when browser storage is unavailable.
  }
}

const clearStoredSelectedProducts = () => {
  try {
    sessionStorage.removeItem(checkoutStorageKey)
  } catch {
    // There is no persisted state to clear when browser storage is unavailable.
  }
}

export const useCartCheckoutStore = defineStore('cartCheckout', {
  state: (): CartCheckoutState => ({
    selectedProducts: getStoredSelectedProducts()
  }),
  
  getters: {
    getSelectedProducts: (state) => state.selectedProducts,
    hasSelectedProducts: (state) => state.selectedProducts.length > 0
  },
  
  actions: {
    setSelectedProducts(products: SelectedProduct[]) {
      this.selectedProducts = products
      persistSelectedProducts(products)
    },
    
    clearSelectedProducts() {
      this.selectedProducts = []
      clearStoredSelectedProducts()
    },
    
    addProduct(product: SelectedProduct) {
      this.selectedProducts.push(product)
      persistSelectedProducts(this.selectedProducts)
    },
    
    removeProduct(skuId: number) {
      const index = this.selectedProducts.findIndex(p => p.skuId === skuId)
      if (index !== -1) {
        this.selectedProducts.splice(index, 1)
        persistSelectedProducts(this.selectedProducts)
      }
    }
  }
})
