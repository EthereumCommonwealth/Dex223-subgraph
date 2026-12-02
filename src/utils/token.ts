import { Address, BigInt, log } from '@graphprotocol/graph-ts'

import { ERC20andERC223 } from '../types/Factory/ERC20andERC223'
import { ERC20andERC223NameBytes } from '../types/Factory/ERC20andERC223NameBytes'
import { ERC20andERC223SymbolBytes } from '../types/Factory/ERC20andERC223SymbolBytes'
import { isNullEthValue } from '.'
import { getStaticDefinition, STATIC_TOKEN_DEFINITIONS, StaticTokenDefinition } from './staticTokenDefinition'
import { tokenConverterContract } from './constants'

function _fetchTokenSymbol(
  tokenAddress: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): string {
  const contract = ERC20andERC223.bind(tokenAddress)
  const contractSymbolBytes = ERC20andERC223SymbolBytes.bind(tokenAddress)

  // try types string and bytes32 for symbol
  let symbolValue = 'unknown'
  const symbolResult = contract.try_symbol()
  if (symbolResult.reverted) {
    const symbolResultBytes = contractSymbolBytes.try_symbol()
    if (!symbolResultBytes.reverted) {
      // for broken pairs that have no symbol function exposed
      if (!isNullEthValue(symbolResultBytes.value.toHexString())) {
        symbolValue = symbolResultBytes.value.toString()
      } else {
        // try with the static definition
        const staticTokenDefinition = getStaticDefinition(tokenAddress, staticTokenDefinitions)
        if (staticTokenDefinition != null) {
          symbolValue = staticTokenDefinition.symbol
        }
      }
    }
  } else {
    symbolValue = symbolResult.value
  }

  return symbolValue
}

export function _fetchTokenName(
  tokenAddress: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): string {
  const contract = ERC20andERC223.bind(tokenAddress)
  const contractNameBytes = ERC20andERC223NameBytes.bind(tokenAddress)

  // try types string and bytes32 for name
  let nameValue = 'unknown'
  const nameResult = contract.try_name()
  if (nameResult.reverted) {
    const nameResultBytes = contractNameBytes.try_name()
    if (!nameResultBytes.reverted) {
      // for broken exchanges that have no name function exposed
      if (!isNullEthValue(nameResultBytes.value.toHexString())) {
        nameValue = nameResultBytes.value.toString()
      } else {
        // try with the static definition
        const staticTokenDefinition = getStaticDefinition(tokenAddress, staticTokenDefinitions)
        if (staticTokenDefinition != null) {
          nameValue = staticTokenDefinition.name
        }
      }
    }
  } else {
    nameValue = nameResult.value
  }

  return nameValue
}

function _fetchTokenTotalSupply(tokenAddress: Address): BigInt {
  const contract = ERC20andERC223.bind(tokenAddress)
  let totalSupplyValue = BigInt.zero()
  const totalSupplyResult = contract.try_totalSupply()
  if (!totalSupplyResult.reverted) {
    totalSupplyValue = totalSupplyResult.value
  }
  return totalSupplyValue
}

function _fetchTokenDecimals(
  tokenAddress: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): BigInt | null {
  const contract = ERC20andERC223.bind(tokenAddress)
  // try types uint8 for decimals
  const decimalResult = contract.try_decimals()

  if (!decimalResult.reverted) {
    // Приведение u8 к i32 перед передачей в BigInt.fromI32
    // console.log()
    // const decimals = BigInt.fromI32(decimalResult.value)
    if (decimalResult.value.lt(BigInt.fromI32(255))) {
      return decimalResult.value
    }
  } else {
    // try with the static definition
    const staticTokenDefinition = getStaticDefinition(tokenAddress, staticTokenDefinitions)
    if (staticTokenDefinition) {
      return staticTokenDefinition.decimals
    }
  }

  return null
}

// Global functions

export function fetchTokenSymbol(
  tokenAddressERC20: Address,
  tokenAddressERC223: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): string {
  const symbol = _fetchTokenSymbol(tokenAddressERC20, staticTokenDefinitions)
  if (symbol == 'unknown') {
    return _fetchTokenSymbol(tokenAddressERC223, staticTokenDefinitions)
  }
  return symbol
}

export function fetchTokenName(
  tokenAddressERC20: Address,
  tokenAddressERC223: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): string {
  const name = _fetchTokenName(tokenAddressERC20, staticTokenDefinitions)
  if (name == 'unknown') {
    return _fetchTokenName(tokenAddressERC223, staticTokenDefinitions)
  }
  return name
}

export function fetchTokenTotalSupply(tokenAddressERC20: Address, tokenAddressERC223: Address): BigInt {
  let totalSupplyValue = _fetchTokenTotalSupply(tokenAddressERC20)
  if (totalSupplyValue.equals(BigInt.zero())) {
    return _fetchTokenTotalSupply(tokenAddressERC223)
  }
  return totalSupplyValue
}

export function fetchTokenDecimals(
  tokenAddressERC20: Address,
  tokenAddressERC223: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): BigInt | null {
  const value = _fetchTokenDecimals(tokenAddressERC20, staticTokenDefinitions)
  if (value === null) {
    return _fetchTokenDecimals(tokenAddressERC223, staticTokenDefinitions)
  }
  return value
}

// ERC-20 makes decimals() optional. The Uniswap mapping this came from skipped the whole
// pool when a token lacked it, so the pool, its liquidity and its swaps never reached the
// subgraph and the app could not list it. Assume 18, as wallets and the market API do.
export const DEFAULT_TOKEN_DECIMALS = 18

export function fetchTokenDecimalsOrDefault(
  tokenAddressERC20: Address,
  tokenAddressERC223: Address,
  staticTokenDefinitions: StaticTokenDefinition[] = STATIC_TOKEN_DEFINITIONS
): BigInt {
  const value = fetchTokenDecimals(tokenAddressERC20, tokenAddressERC223, staticTokenDefinitions)
  if (value === null) {
    log.warning('Token {} has no readable decimals(); assuming {}', [
      tokenAddressERC20.toHexString(),
      DEFAULT_TOKEN_DECIMALS.toString(),
    ])
    return BigInt.fromI32(DEFAULT_TOKEN_DECIMALS)
  }
  return value as BigInt
}

export function fetchTokenInConverter(addressERC20: Address): boolean {
  let resultERC223 = tokenConverterContract.try_getERC223WrapperFor(addressERC20)
  if (!resultERC223.reverted && resultERC223.value.toHexString() != '0x0000000000000000000000000000000000000000') {
    return true
  }
  let resultERC223Origin = tokenConverterContract.try_getERC223OriginFor(addressERC20)
  if (
    !resultERC223Origin.reverted &&
    resultERC223Origin.value.toHexString() != '0x0000000000000000000000000000000000000000'
  ) {
    return true
  }
  let resultERC20 = tokenConverterContract.try_getERC20WrapperFor(addressERC20)
  if (!resultERC20.reverted && resultERC20.value.toHexString() != '0x0000000000000000000000000000000000000000') {
    return true
  }
  return false
}
