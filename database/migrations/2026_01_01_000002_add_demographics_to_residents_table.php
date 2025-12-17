<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('residents', function (Blueprint $table) {
            if (! Schema::hasColumn('residents', 'sex')) {
                $table->string('sex', 10)->nullable()->after('last_name');
            }
            if (! Schema::hasColumn('residents', 'civil_status')) {
                $table->string('civil_status', 30)->nullable()->after('sex');
            }
            if (! Schema::hasColumn('residents', 'place_of_birth')) {
                $table->string('place_of_birth', 255)->nullable()->after('civil_status');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('residents', function (Blueprint $table) {
            if (Schema::hasColumn('residents', 'place_of_birth')) {
                $table->dropColumn('place_of_birth');
            }
            if (Schema::hasColumn('residents', 'civil_status')) {
                $table->dropColumn('civil_status');
            }
            if (Schema::hasColumn('residents', 'sex')) {
                $table->dropColumn('sex');
            }
        });
    }
};


