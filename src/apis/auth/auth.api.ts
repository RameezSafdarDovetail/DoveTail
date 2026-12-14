import { apiRequest } from "../index";
import type {
  CheckEmailExistsPayload,
  CheckEmailExistsResponse,
  LoginContactPayload,
  LoginContactResponse,
  RegisterContactPayload,
  RegisterContactResponse,
  RequestPasswordResetPayload,
  RequestPasswordResetResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  VerifyAccessCodePayload,
  ValidateTokenPayload,
  ValidateTokenResponse,
  VerifyResetCodePayload,
  VerifyResetCodeResponse,
} from "./auth.types";

export async function checkEmailExists(payload: CheckEmailExistsPayload) {
  return apiRequest<CheckEmailExistsResponse>("CheckEmailExists", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginContact(payload: LoginContactPayload) {
  return apiRequest<LoginContactResponse>("LoginContact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerContact(payload: RegisterContactPayload) {
  return apiRequest<RegisterContactResponse>("RegisterContact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function requestPasswordReset(
  payload: RequestPasswordResetPayload
) {
  return apiRequest<RequestPasswordResetResponse>("RequestPasswordReset", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyResetCode(payload: VerifyResetCodePayload) {
  return apiRequest<VerifyResetCodeResponse>("VerifyResetCode", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resetPassword(payload: ResetPasswordPayload) {
  return apiRequest<ResetPasswordResponse>("ResetPassword", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyAccessCode(payload: VerifyAccessCodePayload) {
  return apiRequest<unknown>("VerifyAccessCode", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function validateToken(payload: ValidateTokenPayload) {
  return apiRequest<ValidateTokenResponse>("ValidateToken", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
