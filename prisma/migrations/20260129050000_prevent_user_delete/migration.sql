-- Prevent accidental deletion of users from the database
-- This trigger will block any DELETE operation on the User table
-- If you REALLY need to delete a user, you must first drop this trigger

-- Create a function that raises an exception on delete
CREATE OR REPLACE FUNCTION prevent_user_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'DELETE on User table is not allowed. User ID: %. If this is intentional, contact the database administrator to temporarily disable this protection.', OLD.id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger that calls our function before any delete
CREATE TRIGGER prevent_user_delete_trigger
BEFORE DELETE ON "User"
FOR EACH ROW
EXECUTE FUNCTION prevent_user_delete();

-- Add a comment explaining how to bypass if truly necessary
COMMENT ON TRIGGER prevent_user_delete_trigger ON "User" IS 
'Safety trigger to prevent accidental user deletion. To bypass: DROP TRIGGER prevent_user_delete_trigger ON "User"; then DELETE; then recreate the trigger.';

