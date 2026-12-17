-- Store approval flow: new stores start as 'pendiente' with plan_vence_en NULL until approved by platform admin.
-- Additive only; existing stores are untouched.
-- Rollback: PostgreSQL enums cannot drop values directly; recreate type without 'pendiente' if needed.
ALTER TYPE "public"."estado_tienda" ADD VALUE IF NOT EXISTS 'pendiente' BEFORE 'prueba';
