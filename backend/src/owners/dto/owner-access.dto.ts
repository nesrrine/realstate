import { IsBoolean } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class OwnerAccessDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  enabled: boolean;
}