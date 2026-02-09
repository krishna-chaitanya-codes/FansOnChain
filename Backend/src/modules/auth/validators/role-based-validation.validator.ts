import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { UserRole } from '../../user/domain/user.entity';

@ValidatorConstraint({ name: 'roleBasedValidation', async: false })
export class RoleBasedValidationConstraint
  implements ValidatorConstraintInterface
{
  validate(value: any, args: ValidationArguments): boolean {
    const dto = args.object as { role: UserRole };
    const role = dto.role;

    if (!role) {
      return false;
    }

    // Validate based on role
    if (role === UserRole.CREATOR) {
      return this.validateCreator(dto);
    }

    if (role === UserRole.FAN) {
      return this.validateFan(dto);
    }

    if (role === UserRole.AGENT) {
      return this.validateAgent(dto);
    }

    return false;
  }

  defaultMessage(args: ValidationArguments): string {
    const dto = args.object as { role: UserRole };
    const role = dto.role;

    if (role === UserRole.CREATOR) {
      return 'Creator registration requires: username, firstName, lastName, walletAddress, networkType, documentType, and termsAccepted';
    }

    if (role === UserRole.FAN) {
      return 'Fan registration requires: email and password';
    }

    if (role === UserRole.AGENT) {
      return 'Agent registration requires: email and password';
    }

    return 'Invalid role or missing required fields';
  }

  private validateCreator(dto: any): boolean {
    return (
      !!dto.username &&
      !!dto.creatorFirstName &&
      !!dto.creatorLastName &&
      !!dto.walletAddress &&
      !!dto.networkType &&
      !!dto.documentType &&
      dto.termsAccepted === true
    );
  }

  private validateFan(dto: any): boolean {
    // Fan only needs email and password (which are already validated separately)
    return true;
  }

  private validateAgent(dto: any): boolean {
    // Agent only needs email and password (minimal details)
    return true;
  }
}

export function IsRoleBasedValid(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: RoleBasedValidationConstraint,
    });
  };
}

