import { test, assert, describe, createMockedFunction, clearStore } from 'matchstick-as/assembly/index'
import { ethereum, Address } from '@graphprotocol/graph-ts'
import { fetchTokenInConverter } from '../src/utils/token'
import { ADDRESS_ZERO, TOKEN_CONVERTER_ADDRESS } from '../src/utils/constants'

const D223_ORIGIN_ERC223 = '0x0000000000000000000000000000000000002230'
const D223_WRAPPER_ERC20 = '0x0000000000000000000000000000000000000200'
const ERC20_ORIGIN = '0x0000000000000000000000000000000000000300'
const ERC223_WRAPPER = '0x0000000000000000000000000000000000003223'
const UNCONVERTED_ERC20 = '0x0000000000000000000000000000000000000400'

describe('fetchTokenInConverter', () => {
  test('returns true for ERC-223 origin wrapper (e.g. D223), true for ERC-20 origin, false for unconverted', () => {
    clearStore()
    const converter = Address.fromString(TOKEN_CONVERTER_ADDRESS)
    const zero = Address.fromString(ADDRESS_ZERO)
    const d223Wrapper = Address.fromString(D223_WRAPPER_ERC20)
    const d223Origin = Address.fromString(D223_ORIGIN_ERC223)
    const erc20Origin = Address.fromString(ERC20_ORIGIN)
    const erc223Wrapper = Address.fromString(ERC223_WRAPPER)
    const unconverted = Address.fromString(UNCONVERTED_ERC20)

    createMockedFunction(converter, 'getERC223WrapperFor', 'getERC223WrapperFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(d223Wrapper)])
      .returns([ethereum.Value.fromAddress(zero)])
    createMockedFunction(converter, 'getERC223OriginFor', 'getERC223OriginFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(d223Wrapper)])
      .returns([ethereum.Value.fromAddress(d223Origin)])
    createMockedFunction(converter, 'getERC20WrapperFor', 'getERC20WrapperFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(d223Wrapper)])
      .returns([ethereum.Value.fromAddress(zero)])

    createMockedFunction(converter, 'getERC223WrapperFor', 'getERC223WrapperFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(erc20Origin)])
      .returns([ethereum.Value.fromAddress(erc223Wrapper)])

    createMockedFunction(converter, 'getERC223WrapperFor', 'getERC223WrapperFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(unconverted)])
      .returns([ethereum.Value.fromAddress(zero)])
    createMockedFunction(converter, 'getERC223OriginFor', 'getERC223OriginFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(unconverted)])
      .returns([ethereum.Value.fromAddress(zero)])
    createMockedFunction(converter, 'getERC20WrapperFor', 'getERC20WrapperFor(address):(address)')
      .withArgs([ethereum.Value.fromAddress(unconverted)])
      .returns([ethereum.Value.fromAddress(zero)])

    assert.booleanEquals(fetchTokenInConverter(d223Wrapper), true)
    assert.booleanEquals(fetchTokenInConverter(erc20Origin), true)
    assert.booleanEquals(fetchTokenInConverter(unconverted), false)
  })
})
