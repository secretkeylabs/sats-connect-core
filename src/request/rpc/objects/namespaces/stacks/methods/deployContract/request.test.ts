import * as v from 'valibot';
import { stacksDeployContractParamsSchema, type StacksDeployContractParams } from './request';

const params: StacksDeployContractParams = {
  name: 'my-contract',
  clarityCode: '(define-public (hello) (ok true))',
};

const legacyParams = {
  ...params,
  clarityVersion: 2,
};

describe('stacksDeployContractParamsSchema', () => {
  it('accepts a deploy request without clarityVersion', () => {
    expect(v.parse(stacksDeployContractParamsSchema, params)).toEqual(params);
  });

  it('strips an incoming clarityVersion instead of rejecting it', () => {
    const result = v.safeParse(stacksDeployContractParamsSchema, legacyParams);

    expect(result.success).toBe(true);
    expect(result.success && result.output).toEqual(params);
    expect(result.success && 'clarityVersion' in result.output).toBe(false);
  });

  it('rejects a deploy request missing required fields', () => {
    expect(v.safeParse(stacksDeployContractParamsSchema, { name: 'my-contract' }).success).toBe(
      false
    );
  });
});
