#!/bin/bash

# Script to add credentials: "include" to all authenticated fetch calls

files=(
  "src/lib/hooks/use-social.ts"
  "src/lib/hooks/use-notifications.ts"
  "src/lib/hooks/use-group.ts"
  "src/lib/hooks/use-feed.ts"
  "src/lib/hooks/use-alignment.ts"
)

for file in "${files[@]}"; do
  echo "Processing $file..."
  
  # Add credentials to GET requests (fetch with single string argument)
  sed -i.bak 's/await fetch("\([^"]*\)")/await fetch("\1", { credentials: "include" })/g' "$file"
  
  # Add credentials to POST/PATCH/DELETE requests (fetch with config object)
  # This adds it after the opening brace if not already present
  sed -i.bak '/await fetch(/,/{$/ {
    /credentials/!s/{$/{ credentials: "include",/
  }' "$file"
  
  rm -f "${file}.bak"
done

echo "Done!"

