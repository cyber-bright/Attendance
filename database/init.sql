CREATE SCHEMA IF NOT EXISTS auth_schema;

CREATE TABLE auth_schema.users (
                                   id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
                                   full_name     VARCHAR(100) NOT NULL,
                                   email         VARCHAR(150) UNIQUE NOT NULL,
                                   password_hash VARCHAR(255) NOT NULL,
                                   role          VARCHAR(10)  NOT NULL CHECK (role IN ('OWNER', 'MEMBER')),
                                   created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
                                   updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE SCHEMA IF NOT EXISTS gym_schema;

CREATE TABLE gym_schema.gyms (
                                 id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
                                 owner_id    UUID         NOT NULL,
                                 name        VARCHAR(150) NOT NULL,
                                 description TEXT,
                                 location    VARCHAR(255),
                                 facilities  TEXT,
                                 is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
                                 created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
                                 updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE SCHEMA IF NOT EXISTS membership_schema;

CREATE TABLE membership_schema.plans (
                                         id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
                                         gym_id        UUID          NOT NULL,
                                         name          VARCHAR(100)  NOT NULL,
                                         description   TEXT,
                                         price         DECIMAL(10,2) NOT NULL,
                                         duration_days INTEGER       NOT NULL,
                                         -- 'month' or 'year' — the unit the app's UI bills in. duration_days is
                                         -- still stored (derived from period) so subscription end_date math stays
                                         -- a simple date computation without re-deriving it from period elsewhere.
                                         period        VARCHAR(10)   NOT NULL DEFAULT 'month' CHECK (period IN ('month', 'year')),
                                         -- comma-separated perks, mirrors the gyms.facilities free-text convention
                                         perks         TEXT,
                                         is_active     BOOLEAN       NOT NULL DEFAULT TRUE,
                                         created_at    TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE TABLE membership_schema.subscriptions (
                                                 id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
                                                 member_id   UUID        NOT NULL,
                                                 -- denormalized from the JWT at subscribe time so the owner's
                                                 -- subscribers list can render a name without a cross-service call
                                                 -- back to auth-service for every row.
                                                 member_name VARCHAR(150),
                                                 plan_id     UUID        NOT NULL REFERENCES membership_schema.plans(id),
                                                 gym_id      UUID        NOT NULL,
                                                 status      VARCHAR(12) NOT NULL DEFAULT 'ACTIVE'
                                                     CHECK (status IN ('ACTIVE', 'PENDING', 'EXPIRED', 'CANCELLED')),
                                                 start_date  DATE        NOT NULL DEFAULT CURRENT_DATE,
                                                 end_date    DATE        NOT NULL,
                                                 -- Set while this row is still ACTIVE, by the member choosing "queue for
                                                 -- later" instead of paying for a new plan immediately. Stays on the row
                                                 -- as it flips ACTIVE -> EXPIRED, which is how the app knows a queued
                                                 -- plan is now due for payment. Cleared once the member acts on it
                                                 -- (see MomoPaymentService.initiate).
                                                 queued_plan_id UUID     REFERENCES membership_schema.plans(id),
                                                 created_at  TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE TABLE membership_schema.payments (
                                             id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
                                             member_id       UUID          NOT NULL,
                                             plan_id         UUID          NOT NULL REFERENCES membership_schema.plans(id),
                                             gym_id          UUID          NOT NULL,
                                             -- Nullable: rows from the original instant-approve flow never set this.
                                             -- MoMo-initiated payments always set it, so a status poll can find the
                                             -- exact subscription attempt it belongs to (a member can have more than
                                             -- one PENDING attempt for the same plan if an earlier one timed out).
                                             subscription_id UUID,
                                             amount          DECIMAL(10,2) NOT NULL,
                                             status          VARCHAR(10)   NOT NULL DEFAULT 'PENDING'
                                                 CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED')),
                                             transaction_ref VARCHAR(100)  NOT NULL,
                                             created_at      TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gyms_owner    ON gym_schema.gyms(owner_id);
CREATE INDEX idx_plans_gym     ON membership_schema.plans(gym_id);
CREATE INDEX idx_subs_member   ON membership_schema.subscriptions(member_id);
CREATE INDEX idx_subs_gym      ON membership_schema.subscriptions(gym_id);
CREATE INDEX idx_payments_member ON membership_schema.payments(member_id);
CREATE INDEX idx_payments_gym    ON membership_schema.payments(gym_id);